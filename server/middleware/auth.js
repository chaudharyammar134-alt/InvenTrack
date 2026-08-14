const jwt = require('jsonwebtoken')
const User = require('../models/User')

// Verify JWT — protect all private routes
const protect = async (req, res, next) => {
  try {
    let token
    if (req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1]
    }
    if (!token) {
      return res.status(401).json({ message: 'Access denied. No token provided.' })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    const user = await User.findById(decoded.id).select('-password -refreshToken')

    if (!user) {
      return res.status(401).json({ message: 'User no longer exists' })
    }
    if (!user.isActive) {
      return res.status(401).json({ message: 'Account is deactivated' })
    }

    req.user = user
    next()
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired. Please log in again.' })
    }
    return res.status(401).json({ message: 'Invalid token' })
  }
}

// Role-Based Access Control
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied. Requires one of: ${roles.join(', ')}`
      })
    }
    next()
  }
}

// Admin only
const adminOnly = authorize('admin')

// Admin or Manager
const managerOnly = authorize('admin', 'manager')

module.exports = { protect, authorize, adminOnly, managerOnly }
