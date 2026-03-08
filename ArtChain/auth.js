const jwt = require('jsonwebtoken');
const Session = require('./Session');
const User = require('./User');

/**
 * Authentication Middleware
 * Validates JWT token and checks session
 */
module.exports = async function (req, res, next) {
  // get token from header
  const token = req.header('x-auth-token');

  // check if not token
  if (!token) {
    return res.status(401).json({ msg: 'No token, authorization denied' });
  }

  // verify token
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decoded.user;

    // optional: Validate session (if using session management)
    if (decoded.sessionId) {
      const session = await Session.findOne({
        sessionId: decoded.sessionId,
        userId: decoded.user.id,
        isActive: true,
      });

      if (!session) {
        return res.status(401).json({ msg: 'Session is invalid or expired' });
      }

      // check if session has expired
      if (session.expiresAt < new Date()) {
        await Session.findByIdAndUpdate(session._id, { isActive: false });
        return res.status(401).json({ msg: 'Session has expired' });
      }

      // update last activity
      session.lastActivity = new Date();
      await session.save();
    }

    // optional: Check if user account is active
    const user = await User.findById(decoded.user.id).select('status');
    if (user && user.status !== 'active') {
      return res.status(403).json({ msg: 'Account is not active' });
    }

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ msg: 'Token has expired' });
    }
    res.status(401).json({ msg: 'Token is not valid' });
  }
};
