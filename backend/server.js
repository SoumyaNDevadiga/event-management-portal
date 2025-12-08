require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// Import the middleware
const { authenticateToken, isAdmin } = require('./authMiddleware');
// Import the email service
const { sendWelcomeEmail, sendEventConfirmationEmail } = require('./emailService');

const app = express();
const port = process.env.PORT || 3001;

// --- DATABASE CONNECTION (NEON) ---
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

// --- MIDDLEWARE ---
app.use(cors());

// Increase the JSON payload limit to 50MB to allow for base64 images
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));


// --- AUTOMATIC STATUS UPDATER (NEW FEATURE) ---
// This function runs every minute to check for past events
const updateEventStatuses = async () => {
    try {
        // 1. Mark events as 'Completed' if their date/time has passed
        // We combine event_date and event_time to compare against the current time (NOW())
        const result = await pool.query(`
            UPDATE events 
            SET status = 'Completed' 
            WHERE (event_date + event_time) < NOW() 
            AND status != 'Completed'
        `);
        
        if (result.rowCount > 0) {
            console.log(`Auto-Update: Marked ${result.rowCount} events as Completed.`);
        }
        
    } catch (err) {
        console.error('Error in auto-update job:', err.message);
    }
};

// Run the update check immediately when server starts
updateEventStatuses();

// Then run it every 60 seconds (60000 milliseconds)
setInterval(updateEventStatuses, 60000); 
// --- END AUTOMATIC STATUS UPDATER ---


// --- API ROUTES ---

// 1. AUTH ROUTES
// Register a new user
app.post('/api/register', async (req, res) => {
    const { fullName, email, password } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await pool.query(
            "INSERT INTO users (full_name, email, password_hash, role) VALUES ($1, $2, $3, 'user') RETURNING id, full_name, email, role",
            [fullName, email, hashedPassword]
        );
        const user = newUser.rows[0];

        // Send welcome email in the background
        res.status(201).json(user);

        try {
            await sendWelcomeEmail(user.email, user.full_name);
        } catch (emailError) {
            console.error(`Failed to send welcome email to ${user.email}:`, emailError.message);
        }

    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error registering user' });
    }
});

// Login a user
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const userResult = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (userResult.rows.length === 0) {
            return res.status(400).json({ message: 'Cannot find user' });
        }
        const user = userResult.rows[0];

        if (await bcrypt.compare(password, user.password_hash)) {
            // 1. The payload for the token (keeps it small)
            const userPayloadForToken = { id: user.id, email: user.email, role: user.role };
            const accessToken = jwt.sign(userPayloadForToken, process.env.JWT_SECRET, { expiresIn: '1h' });
            
            // 2. The full user object for the frontend (includes the name)
            const userObjectForFrontend = {
                id: user.id,
                email: user.email,
                role: user.role,
                full_name: user.full_name 
            };
            
            res.json({ accessToken, user: userObjectForFrontend });
        } else {
            res.status(400).json({ message: 'Invalid credentials' });
        }
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server error' });
    }
});

// 2. EVENT ROUTES
// Get all events
app.get('/api/events', async (req, res) => {
    try {
        const allEvents = await pool.query(`
            SELECT e.*, 
                   (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) AS registered
            FROM events e
            ORDER BY event_date ASC
        `);
        res.json(allEvents.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server error' });
    }
});

// Create a new event (Admin only)
app.post('/api/events', [authenticateToken, isAdmin], async (req, res) => {
    const { title, description, category, status, event_date, event_time, venue, capacity, price, organizer, poster_url } = req.body;
    try {
        const newEvent = await pool.query(
            "INSERT INTO events (title, description, category, status, event_date, event_time, venue, capacity, price, organizer, poster_url) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *",
            [title, description, category, status, event_date, event_time, venue, capacity, price, organizer, poster_url]
        );
        res.status(201).json(newEvent.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error creating event' });
    }
});

// Update an event (Admin only)
app.put('/api/events/:id', [authenticateToken, isAdmin], async (req, res) => {
    const { id } = req.params;
    const { title, description, category, status, event_date, event_time, venue, capacity, price, organizer, poster_url } = req.body;
    try {
        const updatedEvent = await pool.query(
            "UPDATE events SET title = $1, description = $2, category = $3, status = $4, event_date = $5, event_time = $6, venue = $7, capacity = $8, price = $9, organizer = $10, poster_url = $11 WHERE id = $12 RETURNING *",
            [title, description, category, status, event_date, event_time, venue, capacity, price, organizer, poster_url, id]
        );
        if (updatedEvent.rows.length === 0) {
            return res.status(404).json({ message: 'Event not found' });
        }
        res.json(updatedEvent.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error updating event' });
    }
});

// Delete an event (Admin only)
app.delete('/api/events/:id', [authenticateToken, isAdmin], async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query("DELETE FROM events WHERE id = $1", [id]);
        res.status(204).json({ message: 'Event deleted' });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error deleting event' });
    }
});

// 3. REGISTRATION ROUTES
// Register for an event (User)
app.post('/api/events/:id/register', authenticateToken, async (req, res) => {
    const eventId = req.params.id;
    const userId = req.user.id;
    
    const client = await pool.connect(); // Use a client for transaction

    try {
        await client.query('BEGIN'); // Start transaction

        // 1. Create the registration
        const newRegistration = await client.query(
            "INSERT INTO registrations (user_id, event_id) VALUES ($1, $2) RETURNING *",
            [userId, eventId]
        );
        
        // 2. Get user and event details for the email
        const userResult = await client.query('SELECT * FROM users WHERE id = $1', [userId]);
        const eventResult = await client.query('SELECT * FROM events WHERE id = $1', [eventId]);
        
        const user = userResult.rows[0];
        const event = eventResult.rows[0];
        
        // 3. Send response to user immediately
        res.status(201).json(newRegistration.rows[0]);
        
        // 4. Commit transaction
        await client.query('COMMIT');
        
        // 5. Send email in the background
        try {
            await sendEventConfirmationEmail(user.email, user.full_name, event);
        } catch (emailError) {
            console.error(`Failed to send event confirmation email to ${user.email}:`, emailError.message);
        }
        
    } catch (err) {
        await client.query('ROLLBACK'); // Rollback on error
        console.error(err.message);
        if (err.code === '23505') { // Unique violation (already registered)
            return res.status(400).json({ message: 'You are already registered for this event.' });
        }
        res.status(500).json({ message: 'Error registering for event' });
    } finally {
        client.release();
    }
});

// Get a user's registered events (User)
app.get('/api/my-events', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    try {
        const myEvents = await pool.query(
            `SELECT e.*, r.status AS registration_status 
             FROM events e
             JOIN registrations r ON e.id = r.event_id
             WHERE r.user_id = $1`,
            [userId]
        );
        res.json(myEvents.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error fetching user events' });
    }
});

// 4. PARTICIPANT ROUTES (Admin)
// Get all participants for all events
app.get('/api/participants', [authenticateToken, isAdmin], async (req, res) => {
    try {
        const participants = await pool.query(`
            SELECT r.id, u.full_name, e.title AS event, u.email, r.status
            FROM registrations r
            JOIN users u ON r.user_id = u.id
            JOIN events e ON r.event_id = e.id
        `);
        res.json(participants.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error fetching participants' });
    }
});

// Update participant status (Approve/Pending)
app.put('/api/participants/:id', [authenticateToken, isAdmin], async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    try {
        const updatedRegistration = await pool.query(
            "UPDATE registrations SET status = $1 WHERE id = $2 RETURNING *",
            [status, id]
        );
        res.json(updatedRegistration.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error updating status' });
    }
});


// 5. SUPPORT QUERY ROUTES
// Create a new query (User)
app.post('/api/support-queries', authenticateToken, async (req, res) => {
    const { subject, message } = req.body;
    const userId = req.user.id;
    
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        
        // 1. Create the query ticket
        const newQuery = await client.query(
            "INSERT INTO support_queries (user_id, subject, status) VALUES ($1, $2, 'Pending') RETURNING *",
            [userId, subject]
        );
        const queryId = newQuery.rows[0].id;

        // 2. Add the first message
        await client.query(
            "INSERT INTO query_messages (query_id, sender_id, message) VALUES ($1, $2, $3)",
            [queryId, userId, message]
        );
        
        await client.query('COMMIT');
        res.status(201).json(newQuery.rows[0]);
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err.message);
        res.status(500).json({ message: 'Error creating query' });
    } finally {
        client.release();
    }
});

// Get a user's queries (User)
app.get('/api/my-queries', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    try {
        const queries = await pool.query(
            `SELECT sq.id, sq.subject, sq.status, 
                    (SELECT MAX(qm.sent_at) FROM query_messages qm WHERE qm.query_id = sq.id) AS lastUpdate
             FROM support_queries sq
             WHERE sq.user_id = $1
             ORDER BY lastUpdate DESC`,
            [userId]
        );
        res.json(queries.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error fetching user queries' });
    }
});

// Get all queries (Admin)
app.get('/api/support-queries', [authenticateToken, isAdmin], async (req, res) => {
     try {
        const queries = await pool.query(`
            SELECT sq.id, sq.subject, sq.status, u.full_name AS user_name,
                   (SELECT MAX(qm.sent_at) FROM query_messages qm WHERE qm.query_id = sq.id) AS lastUpdate
            FROM support_queries sq
            JOIN users u ON sq.user_id = u.id
            ORDER BY lastUpdate DESC
        `);
        res.json(queries.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error fetching all queries' });
    }
});

// Get messages for a specific query (User + Admin)
app.get('/api/support-queries/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    try {
        const queryDetails = await pool.query("SELECT * FROM support_queries WHERE id = $1", [id]);
        const messages = await pool.query(
            `SELECT qm.*, u.role AS sender_role 
             FROM query_messages qm
             JOIN users u ON qm.sender_id = u.id
             WHERE qm.query_id = $1 
             ORDER BY qm.sent_at ASC`, 
            [id]
        );
        
        // Authorization check: only user who created it or admin
        if (req.user.role !== 'admin' && queryDetails.rows[0].user_id !== req.user.id) {
            return res.status(403).json({ message: 'Not authorized' });
        }
        
        res.json({ details: queryDetails.rows[0], messages: messages.rows });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error fetching query details' });
    }
});

// Reply to a query (User + Admin)
app.post('/api/support-queries/:id/reply', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { message } = req.body;
    const senderId = req.user.id;
    
    try {
        const newMessage = await pool.query(
            "INSERT INTO query_messages (query_id, sender_id, message) VALUES ($1, $2, $3) RETURNING *",
            [id, senderId, message]
        );
        
        // If admin replies, set status to 'In Progress'
        if(req.user.role === 'admin') {
            await pool.query("UPDATE support_queries SET status = 'In Progress' WHERE id = $1", [id]);
        }
        
        res.status(201).json(newMessage.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error sending reply' });
    }
});

// Update query status (Admin)
app.put('/api/support-queries/:id/status', [authenticateToken, isAdmin], async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    try {
        const updatedQuery = await pool.query(
            "UPDATE support_queries SET status = $1 WHERE id = $2 RETURNING *",
            [status, id]
        );
        res.json(updatedQuery.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error updating status' });
    }
});


// 6. FEEDBACK ROUTES
app.post('/api/feedback', authenticateToken, async (req, res) => {
    const { eventId, rating, comment } = req.body;
    const userId = req.user.id;
    try {
        const newFeedback = await pool.query(
            "INSERT INTO feedback (user_id, event_id, rating, comment) VALUES ($1, $2, $3, $4) RETURNING *",
            [userId, eventId, rating, comment]
        );
        res.status(201).json(newFeedback.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error submitting feedback' });
    }
});

// --- NEW ROUTE: Get all feedback (Admin only) ---
app.get('/api/admin/feedback', [authenticateToken, isAdmin], async (req, res) => {
    try {
        const feedback = await pool.query(`
            SELECT f.id, f.rating, f.comment, f.submitted_at, 
                   u.full_name as user_name, e.title as event_title
            FROM feedback f
            JOIN users u ON f.user_id = u.id
            JOIN events e ON f.event_id = e.id
            ORDER BY f.submitted_at DESC
        `);
        res.json(feedback.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error fetching feedback' });
    }
});


// 7. ANALYTICS & SETTINGS ROUTES
// Get Admin Dashboard Stats
app.get('/api/admin/stats', [authenticateToken, isAdmin], async (req, res) => {
    try {
        // Run queries in parallel for better performance
        const [totalEventsResult, totalRegsResult, pendingQueriesResult, occupancyResult] = await Promise.all([
            pool.query("SELECT COUNT(*) FROM events"),
            pool.query("SELECT COUNT(*) FROM registrations"),
            pool.query("SELECT COUNT(*) FROM support_queries WHERE status = 'Pending'"),
            pool.query("SELECT AVG( (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) / e.capacity::float ) * 100 AS avg_occupancy FROM events e WHERE e.capacity > 0")
        ]);

        res.json({
            totalEvents: totalEventsResult.rows[0].count,
            totalRegistrations: totalRegsResult.rows[0].count,
            pendingQueries: pendingQueriesResult.rows[0].count,
            avgOccupancy: parseFloat(occupancyResult.rows[0].avg_occupancy || 0).toFixed(1)
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error fetching stats' });
    }
});

// Get data for new Admin Analytics page
app.get('/api/admin/analytics', [authenticateToken, isAdmin], async (req, res) => {
     try {
        // Run queries in parallel for better performance
        const [eventAnalyticsResult, userSignupsResult] = await Promise.all([
             pool.query("SELECT * FROM get_event_analytics()"),
             pool.query("SELECT DATE(created_at) AS signup_date, COUNT(*) AS count FROM users GROUP BY signup_date ORDER BY signup_date ASC LIMIT 30")
        ]);

        res.json({
            eventAnalytics: eventAnalyticsResult.rows,
            userSignups: userSignupsResult.rows
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error fetching analytics' });
    }
});

// Get User Profile (for Settings)
app.get('/api/user/profile', authenticateToken, async (req, res) => {
    try {
        const userProfile = await pool.query(
            "SELECT id, full_name, email, role FROM users WHERE id = $1",
            [req.user.id]
        );
        res.json(userProfile.rows[0]);
    } catch (err) {
         console.error(err.message);
        res.status(500).json({ message: 'Error fetching profile' });
    }
});

// Update User Profile (for Settings)
app.put('/api/user/profile', authenticateToken, async (req, res) => {
    const { fullName, email } = req.body;
    try {
        const updatedUser = await pool.query(
            "UPDATE users SET full_name = $1, email = $2 WHERE id = $3 RETURNING id, full_name, email, role",
            [fullName, email, req.user.id]
        );
        res.json(updatedUser.rows[0]);
    } catch (err) {
         console.error(err.message);
        res.status(500).json({ message: 'Error updating profile' });
    }
});

// Update User Password (for Settings)
app.put('/api/user/password', authenticateToken, async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    try {
        const userResult = await pool.query("SELECT * FROM users WHERE id = $1", [req.user.id]);
        const user = userResult.rows[0];
        
        if (await bcrypt.compare(currentPassword, user.password_hash)) {
            const hashedNewPassword = await bcrypt.hash(newPassword, 10);
            await pool.query("UPDATE users SET password_hash = $1 WHERE id = $2", [hashedNewPassword, req.user.id]);
            res.json({ message: 'Password updated successfully' });
        } else {
            res.status(400).json({ message: 'Incorrect current password' });
        }
    } catch (err) {
         console.error(err.message);
        res.status(500).json({ message: 'Error updating password' });
    }
});


// --- START SERVER ---
app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});