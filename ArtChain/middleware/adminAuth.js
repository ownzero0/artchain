const User = require('../User');

/**
 * Admin Authorization Middleware
 * Checks if the authenticated user is an admin
 * Must be used after the auth middleware
 */
module.exports = async function (req, res, next) {
  try {
    // Check if user is authenticated (this should be set by auth middleware)
    if (!req.user || !req.user.id) {
      return res.status(401).json({ msg: 'No authentication, authorization denied' });
    }

    // Fetch user from database
    const user = await User.findById(req.user.id).select('-password');

    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    // Check if user is admin (via isAdmin flag or role)
    const isAdminRole = user.isAdmin || user.role === 'admin';
    if (!isAdminRole) {
      return res.status(403).json({ msg: 'Access denied. Admin privileges required.' });
    }

    // Check if user account is active
    if (user.status !== 'active') {
      return res.status(403).json({ msg: 'Account is not active' });
    }

    // Attach user object to request
    req.userObj = user;

    next();
  } catch (err) {
    console.error('Admin auth middleware error:', err.message);
    res.status(500).json({ msg: 'Server error during authorization' });
  }
};
