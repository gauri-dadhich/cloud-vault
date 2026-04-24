import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const protect = async (req, res, next) => {
  try {
    // frontend sends token in headers like:
    // Authorization: Bearer eyJhbGci...
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized, no token' });
    }

    // extract just the token part after "Bearer "
    const token = authHeader.split(' ')[1];

    // verify token is valid and not expired
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // attach the user to req so any controller can use req.user
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
      return res.status(401).json({ message: 'User not found' });
    }

    next();

  } catch (error) {
    res.status(401).json({ message: 'Token invalid or expired' });
  }
};

export default protect;