const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('./User');
const Session = require('./Session');
const Transaction = require('./Transaction');
const auth = require('./auth');
const adminAuth = require('./middleware/adminAuth');
const upload = require('./middleware/upload');
const { uploadToIPFS } = require('./services/ipfsService');

const router = express.Router();

// @route   POST api/users/register
// @desc   Register a new user
router.post('/register', async (req, res) => {
  const { fullName, email, password, walletAddress } = req.body;

  try {
    // validation
    if (!fullName || !email || !password) {
      return res.status(400).json({ msg: 'Please provide all required fields' });
    }

    // check if user already exists
    let user = await User.findOne({ email: email.toLowerCase() });
    if (user) {
      return res.status(400).json({ msg: 'User already exists' });
    }

    // create user (wallet address is linked after login, not enforced at registration)
    user = new User({
      fullName,
      email: email.toLowerCase(),
      password,
    });

    await user.save();

    // create session
    const sessionId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const session = new Session({
      userId: user.id,
      sessionId,
      expiresAt,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    await session.save();

    // create JWT payload
    const payload = {
      user: { id: user.id },
      sessionId: sessionId,
    };

    jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '24h' }, (err, token) => {
      if (err) throw err;

      res.json({
        token,
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          walletAddress: user.walletAddress,
          isAdmin: user.isAdmin,
          role: user.role,
          kycVerified: user.kycVerified,
          kycStatus: user.kycStatus,
        },
      });
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/users/login
// @desc   Authenticate user & get token
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    // validation
    if (!email || !password) {
      return res.status(400).json({ msg: 'Please provide email and password' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    // check if account is active
    if (user.status !== 'active') {
      return res.status(403).json({ msg: `Account is ${user.status}`, reason: user.banReason });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    // update login tracking
    user.lastLogin = new Date();
    user.loginCount += 1;
    await user.save();

    // create session
    const sessionId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const session = new Session({
      userId: user.id,
      sessionId,
      expiresAt,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    await session.save();

    // create JWT payload
    const payload = {
      user: { id: user.id },
      sessionId: sessionId,
    };

    jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '24h' }, (err, token) => {
      if (err) throw err;

      res.json({
        token,
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          walletAddress: user.walletAddress,
          isAdmin: user.isAdmin,
          role: user.role,
          kycVerified: user.kycVerified,
          kycStatus: user.kycStatus,
          joinDate: user.joinDate,
          lastLogin: user.lastLogin,
        },
      });
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/users/profile
// @desc   Get current user profile
// @access   Private
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT api/users/profile
// @desc   Update user profile
// @access   Private
router.put('/profile', auth, async (req, res) => {
  const { fullName, walletAddress } = req.body;

  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    // update fields
    if (fullName) user.fullName = fullName;
    if (walletAddress && walletAddress !== user.walletAddress) {
      // check if wallet address is already used
      const walletExists = await User.findOne({ walletAddress: walletAddress.toLowerCase(), _id: { $ne: user._id } });
      if (walletExists) {
        return res.status(400).json({ msg: 'Wallet address already registered' });
      }
      user.walletAddress = walletAddress.toLowerCase();
    }

    await user.save();

    res.json({
      msg: 'Profile updated successfully',
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        walletAddress: user.walletAddress,
      },
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/users/kyc
// @desc   Submit KYC documents
// @access   Private
router.post('/kyc', auth, upload.kycDocuments, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    // check if files are uploaded
    if (!req.files || !req.files.idImage || !req.files.selfieImage) {
      return res.status(400).json({ msg: 'Please upload both ID and selfie images' });
    }

    // upload ID image to IPFS (organized under KYC/UserName/)
    const idImageFile = req.files.idImage[0];
    const kycFolderInfo = {
      folder: 'KYC',
      userName: user.fullName,
      userId: user._id.toString(),
    };
    const idImageResult = await uploadToIPFS(idImageFile.buffer, idImageFile.originalname, kycFolderInfo);

    // upload selfie image to IPFS
    const selfieImageFile = req.files.selfieImage[0];
    const selfieImageResult = await uploadToIPFS(selfieImageFile.buffer, selfieImageFile.originalname, kycFolderInfo);

    // update user KYC documents
    user.kycDocuments = {
      idImageIPFS: idImageResult.ipfsHash,
      selfieImageIPFS: selfieImageResult.ipfsHash,
      submittedAt: new Date(),
    };
    user.kycStatus = 'pending';

    await user.save();

    res.json({
      msg: 'KYC documents uploaded successfully',
      idImageIPFS: idImageResult.ipfsHash,
      selfieImageIPFS: selfieImageResult.ipfsHash,
      idImageUrl: idImageResult.gatewayUrl,
      selfieImageUrl: selfieImageResult.gatewayUrl,
      kycStatus: user.kycStatus,
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
});

// @route   POST api/users/kyc/submit
// @desc   Submit KYC with pre-uploaded IPFS hashes (from frontend)
// @access   Private
router.post('/kyc/submit', auth, async (req, res) => {
  try {
    const { ipfsData, verificationResult, documentType, verified } = req.body;

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    // update user KYC documents with IPFS hashes
    user.kycDocuments = {
      folderIPFS: ipfsData?.folderHash || null,
      folderUrl: ipfsData?.folderUrl || null,
      idImageIPFS: ipfsData?.idImageHash || null,
      selfieImageIPFS: ipfsData?.selfieImageHash || null,
      idImageUrl: ipfsData?.idImageUrl || null,
      selfieImageUrl: ipfsData?.selfieImageUrl || null,
      documentType: documentType || 'government_id',
      verificationResult: verificationResult || null,
      ipfsData: ipfsData || null,
      submittedAt: new Date(),
    };

    // always set to pending — admin must manually approve/reject
    user.kycVerified = false;
    user.kycStatus = 'pending';

    await user.save();

    res.json({
      msg: 'KYC submitted for review',
      kycVerified: user.kycVerified,
      kycStatus: user.kycStatus,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        kycVerified: user.kycVerified,
        kycStatus: user.kycStatus,
      },
    });
  } catch (err) {
    console.error('KYC submit error:', err.message);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
});

// @route   PUT api/users/:id/verify-kyc
// @desc   Admin verify user KYC
// @access   Private (Admin only)
router.put('/:id/verify-kyc', [auth, adminAuth], async (req, res) => {
  const { approved, rejectionReason } = req.body;

  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    if (approved) {
      user.kycVerified = true;
      user.kycStatus = 'verified';
      user.kycDocuments.verifiedAt = new Date();
      user.kycDocuments.verifiedBy = req.user.id;

      // create transaction record
      const transaction = new Transaction({
        type: 'kyc_verified',
        toUser: user._id,
        metadata: {
          verifiedBy: req.user.id,
          verifiedAt: new Date(),
        },
      });
      await transaction.save();
    } else {
      user.kycVerified = false;
      user.kycStatus = 'rejected';
      user.kycDocuments.rejectionReason = rejectionReason || 'KYC documents rejected';
    }

    await user.save();

    res.json({
      msg: approved ? 'KYC verified successfully' : 'KYC rejected',
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        kycVerified: user.kycVerified,
        kycStatus: user.kycStatus,
      },
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT api/users/:id/ban
// @desc   Admin ban user
// @access   Private (Admin only)
router.put('/:id/ban', [auth, adminAuth], async (req, res) => {
  const { reason } = req.body;

  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    if (user.isAdmin) {
      return res.status(400).json({ msg: 'Cannot ban an admin user' });
    }

    user.status = 'banned';
    user.banReason = reason || 'Violated platform terms';
    user.bannedAt = new Date();
    user.bannedBy = req.user.id;

    await user.save();

    // deactivate all user sessions
    await Session.updateMany({ userId: user._id }, { isActive: false });

    res.json({
      msg: 'User banned successfully',
      user: {
        id: user.id,
        fullName: user.fullName,
        status: user.status,
        banReason: user.banReason,
      },
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT api/users/:id/unban
// @desc   Admin unban user
// @access   Private (Admin only)
router.put('/:id/unban', [auth, adminAuth], async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    user.status = 'active';
    user.banReason = undefined;
    user.bannedAt = undefined;
    user.bannedBy = undefined;

    await user.save();

    res.json({
      msg: 'User unbanned successfully',
      user: {
        id: user.id,
        fullName: user.fullName,
        status: user.status,
      },
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT api/users/:id/warn
// @desc   Admin warn user
// @access   Private (Admin only)
router.put('/:id/warn', [auth, adminAuth], async (req, res) => {
  const { reason } = req.body;

  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    user.warnings.push({
      date: new Date(),
      adminId: req.user.id,
      reason: reason || 'Warning issued',
    });

    await user.save();

    res.json({
      msg: 'Warning issued successfully',
      user: {
        id: user.id,
        fullName: user.fullName,
        warnings: user.warnings,
      },
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/users/stats
// @desc   Get user statistics
// @access   Private (Admin only)
router.get('/stats', [auth, adminAuth], async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ status: 'active' });
    const bannedUsers = await User.countDocuments({ status: 'banned' });
    const kycVerified = await User.countDocuments({ kycVerified: true });
    // only count users who actually submitted KYC documents and are still pending
    const kycPending = await User.countDocuments({
      kycStatus: 'pending',
      kycVerified: false,
      'kycDocuments.submittedAt': { $exists: true },
    });

    res.json({
      totalUsers,
      activeUsers,
      bannedUsers,
      kycVerified,
      kycPending,
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/users
// @desc   Get all users
// @access   Private (Admin only)
router.get('/', [auth, adminAuth], async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
