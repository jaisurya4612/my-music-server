import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'music-server-jwt-secret-key-12345';

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Extract token from "Bearer <TOKEN>"

  if (!token) {
    return res.status(401).json({ error: 'Access token required. Please log in.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      console.warn('JWT Verification failed:', err.message);
      return res.status(403).json({ error: 'Invalid or expired session. Please log in again.' });
    }
    
    req.user = user; // Set user context on request: { id, username }
    next();
  });
};
