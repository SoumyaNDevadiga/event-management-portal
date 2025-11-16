-- This SQL script is designed for PostgreSQL, which is used by NeonDB.
-- You can run this directly in the Neon SQL editor to create your tables.

-- Table for Users (both 'user' and 'admin')
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'user', -- 'user' or 'admin'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table for Events
CREATE TABLE events (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    status VARCHAR(50) DEFAULT 'Upcoming', -- 'Upcoming', 'Ongoing', 'Completed'
    event_date DATE NOT NULL,
    event_time TIME NOT NULL,
    venue VARCHAR(255) NOT NULL,
    capacity INTEGER NOT NULL,
    price NUMERIC(10, 2) DEFAULT 0,
    organizer VARCHAR(255),
    poster_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table to link Users and Events (Registrations)
CREATE TABLE registrations (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'Approved', -- 'Approved', 'Pending'
    registered_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, event_id) -- A user can only register for an event once
);

-- Table for Feedback
CREATE TABLE feedback (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table for Support Queries (the main ticket)
CREATE TABLE support_queries (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'Pending', -- 'Pending', 'In Progress', 'Resolved'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table for individual messages within a Support Query
CREATE TABLE query_messages (
    id SERIAL PRIMARY KEY,
    query_id INTEGER NOT NULL REFERENCES support_queries(id) ON DELETE CASCADE,
    sender_id INTEGER NOT NULL REFERENCES users(id), -- Can be a user or an admin
    message TEXT NOT NULL,
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create a function to get registration counts (for admin dashboard)
CREATE OR REPLACE FUNCTION get_total_registrations()
RETURNS INTEGER AS $$
DECLARE
    total_regs INTEGER;
BEGIN
    SELECT COUNT(*) INTO total_regs FROM registrations;
    RETURN total_regs;
END;
$$ LANGUAGE plpgsql;

-- Create a function to get event statistics (for admin analytics)
CREATE OR REPLACE FUNCTION get_event_analytics()
RETURNS TABLE(event_id INTEGER, event_title VARCHAR, registration_count BIGINT) AS $$
BEGIN
    RETURN QUERY
    SELECT
        e.id,
        e.title,
        COUNT(r.id) AS registration_count
    FROM
        events e
    LEFT JOIN
        registrations r ON e.id = r.event_id
    GROUP BY
        e.id, e.title
    ORDER BY
        registration_count DESC;
END;
$$ LANGUAGE plpgsql;