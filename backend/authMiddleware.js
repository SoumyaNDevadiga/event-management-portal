const jwt = require('jsonwebtoken');

// This function checks for a valid JWT in the request header
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
    
    if (token == null) return res.sendStatus(401); // No token provided

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            // If token is expired or invalid, send a JSON error
            // This prevents "Failed to fetch" errors on the frontend
            return res.status(403).json({ message: 'Session expired. Please logout and login again.' });
        }
        req.user = user; // Add the user payload ( {id, email, role} ) to the request object
        next(); // Proceed to the next middleware or route handler
    });
};

// This function checks if the authenticated user is an 'admin'
const isAdmin = (req, res, next) => {
    // This middleware *must* run *after* authenticateToken
    if (req.user && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Admin access required. You do not have permission.' });
    }
    next();
};

module.exports = {
    authenticateToken,
    isAdmin
};