const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  // Get token from header
  let token = req.header('x-auth-token');
  console.log('Token from x-auth-token header:', token);
  
  // If no x-auth-token, check Authorization header
  if (!token) {
    const authHeader = req.header('Authorization');
    console.log('Authorization header:', authHeader);
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7); // Remove 'Bearer ' prefix
      console.log('Token extracted from Authorization header:', token);
    }
  }
  
  // Check if no token
  if (!token) {
    console.log('No token found, authorization denied');
    return res.status(401).json({ message: 'No token, authorization denied' });
  }
  
  // Verify token
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    console.log('Decoded token:', decoded);
    req.user = decoded.user;
    next();
  } catch (err) {
    console.log('Token verification error:', err.message);
    res.status(401).json({ message: 'Token is not valid' });
  }
};
