const express = require('express');
const Transaction = require('./Transaction');
const auth = require('./auth');
const adminAuth = require('./middleware/adminAuth');

const router = express.Router();

// @route   GET api/transactions
// @desc   Get all transactions
// @access   Private (Admin only)
router.get('/', [auth, adminAuth], async (req, res) => {
  try {
    const { type, limit = 50, skip = 0 } = req.query;

    const query = type ? { type } : {};

    const transactions = await Transaction.find(query)
      .populate('artworkId', 'title artist imageUrl')
      .populate('fromUser', 'fullName email walletAddress')
      .populate('toUser', 'fullName email walletAddress')
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const totalCount = await Transaction.countDocuments(query);

    res.json({
      transactions,
      totalCount,
      limit: parseInt(limit),
      skip: parseInt(skip),
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/transactions/user/:userId
// @desc   Get transactions for a specific user
// @access   Private
router.get('/user/:userId', auth, async (req, res) => {
  try {
    // check if user is requesting their own transactions or is admin
    const isOwnTransactions = req.user.id === req.params.userId;

    if (!isOwnTransactions) {
      const User = require('./User');
      const user = await User.findById(req.user.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ msg: 'Not authorized to view these transactions' });
      }
    }

    const transactions = await Transaction.find({
      $or: [
        { fromUser: req.params.userId },
        { toUser: req.params.userId },
      ],
    })
      .populate('artworkId', 'title artist imageUrl')
      .populate('fromUser', 'fullName email walletAddress')
      .populate('toUser', 'fullName email walletAddress')
      .sort({ timestamp: -1 });

    res.json(transactions);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Invalid user ID' });
    }
    res.status(500).send('Server error');
  }
});

// @route   GET api/transactions/artwork/:artworkId
// @desc   Get transaction history for a specific artwork
router.get('/artwork/:artworkId', async (req, res) => {
  try {
    const transactions = await Transaction.find({ artworkId: req.params.artworkId })
      .populate('fromUser', 'fullName email walletAddress')
      .populate('toUser', 'fullName email walletAddress')
      .sort({ timestamp: -1 });

    res.json(transactions);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Invalid artwork ID' });
    }
    res.status(500).send('Server error');
  }
});

// @route   GET api/transactions/:id
// @desc   Get single transaction
// @access   Private
router.get('/:id', auth, async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('artworkId', 'title artist imageUrl')
      .populate('fromUser', 'fullName email walletAddress')
      .populate('toUser', 'fullName email walletAddress');

    if (!transaction) {
      return res.status(404).json({ msg: 'Transaction not found' });
    }

    res.json(transaction);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Transaction not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   GET api/transactions/stats/summary
// @desc   Get transaction statistics
// @access   Private (Admin only)
router.get('/stats/summary', [auth, adminAuth], async (req, res) => {
  try {
    const totalTransactions = await Transaction.countDocuments();
    const artworkRegistered = await Transaction.countDocuments({ type: 'artwork_registered' });
    const artworkSold = await Transaction.countDocuments({ type: 'artwork_sold' });
    const kycVerified = await Transaction.countDocuments({ type: 'kyc_verified' });

    // calculate total volume (sum of all transaction amounts)
    const volumeResult = await Transaction.aggregate([
      { $match: { amount: { $exists: true, $ne: null } } },
      { $group: { _id: null, totalVolume: { $sum: '$amount' } } },
    ]);

    const totalVolume = volumeResult.length > 0 ? volumeResult[0].totalVolume : 0;

    res.json({
      totalTransactions,
      transactionsByType: {
        artworkRegistered,
        artworkSold,
        kycVerified,
      },
      totalVolume,
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
