const User = require('../User');

/**
 * KYC Verification Middleware
 * Checks if the authenticated user has completed KYC verification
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

    // Check if user has completed KYC verification
    if (!user.kycVerified || user.kycStatus !== 'verified') {
      return res.status(403).json({
        msg: 'KYC verification required. Please complete your KYC verification to access this feature.',
        kycStatus: user.kycStatus,
        kycVerified: user.kycVerified
      });
    }

    // Check if user account is active
    if (user.status !== 'active') {
      return res.status(403).json({ msg: 'Account is not active' });
    }

    // Attach user object to request
    req.userObj = user;

    next();
  } catch (err) {
    console.error('KYC auth middleware error:', err.message);
    res.status(500).json({ msg: 'Server error during authorization' });
  }
};
