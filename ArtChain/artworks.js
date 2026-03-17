const express = require('express');
const Artwork = require('./Artwork');
const User = require('./User');
const Transaction = require('./Transaction');
const auth = require('./auth');
const adminAuth = require('./middleware/adminAuth');
const upload = require('./middleware/upload');
const { uploadToIPFS } = require('./services/ipfsService');

const router = express.Router();

// @route   GET api/artworks
// @desc   Get all artworks
router.get('/', async (req, res) => {
  try {
    const artworks = await Artwork.find()
      .populate('owner', 'fullName email walletAddress')
      .sort({ createdAt: -1 });
    res.json(artworks);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/artworks/:id
// @desc   Get single artwork
router.get('/:id', async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id)
      .populate('owner', 'fullName email walletAddress kycVerified')
      .populate('approvedBy', 'fullName email')
      .populate('rejectedBy', 'fullName email');

    if (!artwork) {
      return res.status(404).json({ msg: 'Artwork not found' });
    }

    // increment view count
    artwork.viewCount += 1;
    await artwork.save();

    res.json(artwork);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Artwork not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   POST api/artworks
// @desc   Add a new artwork with IPFS upload
// @access   Private
router.post('/', auth, (req, res, next) => {
  upload.artworkImage(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ msg: 'File too large. Maximum size is 50MB.' });
      }
      return res.status(400).json({ msg: err.message });
    }
    next();
  });
}, async (req, res) => {
  const { title, artist, description, period, collection, price, isForSale, currency, walletAddress: bodyWallet } = req.body;

  try {
    // validation
    if (!title || !artist || !description) {
      return res.status(400).json({ msg: 'Please provide title, artist, and description' });
    }

    // check if image is uploaded
    if (!req.file) {
      return res.status(400).json({ msg: 'Please upload an artwork image' });
    }

    // get user info
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    // upload image to IPFS (organized under Artworks/UserName/)
    const imageFile = req.file;
    const ipfsResult = await uploadToIPFS(imageFile.buffer, imageFile.originalname, {
      folder: 'Artworks',
      userName: user.fullName,
      userId: user._id.toString(),
    });

    // create artwork
    const newArtwork = new Artwork({
      title,
      artist,
      description,
      period,
      collection,
      imageUrl: ipfsResult.gatewayUrl,
      ipfsHash: ipfsResult.ipfsHash,
      owner: req.user.id,
      ownerWalletAddress: user.walletAddress || bodyWallet || undefined,
      creatorWalletAddress: user.walletAddress || bodyWallet || undefined,
      price: price ? parseFloat(price) : undefined,
      isForSale: isForSale === 'true' || isForSale === true,
      currency: currency || 'ETH',
      approved: true,
    });

    const artwork = await newArtwork.save();

    // create transaction record
    const transaction = new Transaction({
      type: 'artwork_registered',
      artworkId: artwork._id,
      fromUser: req.user.id,
      fromWallet: user.walletAddress,
      metadata: {
        title: artwork.title,
        artist: artwork.artist,
        ipfsHash: ipfsResult.ipfsHash,
      },
    });
    await transaction.save();

    res.status(201).json({
      msg: 'Artwork uploaded successfully to IPFS',
      artwork,
      ipfsHash: ipfsResult.ipfsHash,
      ipfsGatewayUrl: ipfsResult.gatewayUrl,
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// @route   PUT api/artworks/:id
// @desc   Update artwork
// @access   Private (Owner or Admin)
router.put('/:id', auth, async (req, res) => {
  const { title, artist, description, period, collection, price, isForSale, currency,
          aiVerified, verificationScore, approved, rejected, imageUrl } = req.body;

  try {
    let artwork = await Artwork.findById(req.params.id);

    if (!artwork) {
      return res.status(404).json({ msg: 'Artwork not found' });
    }

    // check if user is the owner or admin
    const user = await User.findById(req.user.id);
    if (artwork.owner.toString() !== req.user.id && !user.isAdmin) {
      return res.status(403).json({ msg: 'Not authorized to update this artwork' });
    }

    // update fields
    if (title) artwork.title = title;
    if (artist) artwork.artist = artist;
    if (description) artwork.description = description;
    if (period) artwork.period = period;
    if (collection) artwork.collection = collection;
    if (price !== undefined) artwork.price = parseFloat(price);
    if (isForSale !== undefined) {
      artwork.isForSale = isForSale === 'true' || isForSale === true;
      // auto-approve when listing for sale so it appears in marketplace
      if (artwork.isForSale) artwork.approved = true;
    }
    if (currency) artwork.currency = currency;

    // update verification fields
    if (aiVerified !== undefined) artwork.aiVerified = aiVerified;
    if (verificationScore !== undefined) artwork.verificationScore = verificationScore;
    if (approved !== undefined) artwork.approved = approved;
    if (rejected !== undefined) artwork.rejected = rejected;
    // allow admin to fix imageUrl
    if (imageUrl && user.isAdmin) artwork.imageUrl = imageUrl;

    await artwork.save();

    res.json({
      msg: 'Artwork updated successfully',
      artwork,
    });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Artwork not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   DELETE api/artworks/:id
// @desc   Delete artwork
// @access   Private (Owner or Admin)
router.delete('/:id', auth, async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id);

    if (!artwork) {
      return res.status(404).json({ msg: 'Artwork not found' });
    }

    // check if user is the owner or admin
    const user = await User.findById(req.user.id);
    if (artwork.owner.toString() !== req.user.id && !user.isAdmin) {
      return res.status(403).json({ msg: 'Not authorized to delete this artwork' });
    }

    await artwork.deleteOne();

    res.json({ msg: 'Artwork deleted successfully' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Artwork not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/artworks/:id/approve
// @desc   Admin approve artwork
// @access   Private (Admin only)
router.put('/:id/approve', [auth, adminAuth], async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id);

    if (!artwork) {
      return res.status(404).json({ msg: 'Artwork not found' });
    }

    artwork.approved = true;
    artwork.rejected = false;
    artwork.isForSale = true;
    artwork.approvedBy = req.user.id;
    artwork.approvalDate = new Date();
    artwork.rejectionReason = undefined;

    await artwork.save();

    res.json({
      msg: 'Artwork approved successfully',
      artwork,
    });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Artwork not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/artworks/:id/reject
// @desc   Admin reject artwork
// @access   Private (Admin only)
router.put('/:id/reject', [auth, adminAuth], async (req, res) => {
  const { reason } = req.body;

  try {
    const artwork = await Artwork.findById(req.params.id);

    if (!artwork) {
      return res.status(404).json({ msg: 'Artwork not found' });
    }

    artwork.approved = false;
    artwork.rejected = true;
    artwork.rejectedBy = req.user.id;
    artwork.rejectionReason = reason || 'Artwork did not meet platform standards';

    await artwork.save();

    res.json({
      msg: 'Artwork rejected',
      artwork,
    });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Artwork not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   GET api/artworks/marketplace
// @desc   Get artworks for sale
router.get('/filter/marketplace', async (req, res) => {
  try {
    const artworks = await Artwork.find({ isForSale: true, approved: true })
      .populate('owner', 'fullName email walletAddress kycVerified')
      .sort({ createdAt: -1 });

    res.json(artworks);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/artworks/user/:userId
// @desc   Get user's artworks
router.get('/user/:userId', async (req, res) => {
  try {
    const artworks = await Artwork.find({ owner: req.params.userId })
      .sort({ createdAt: -1 });

    res.json(artworks);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'User not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   GET api/artworks/pending/approval
// @desc   Get artworks pending approval
// @access   Private (Admin only)
router.get('/pending/approval', [auth, adminAuth], async (req, res) => {
  try {
    const artworks = await Artwork.find({ approved: false, rejected: false })
      .populate('owner', 'fullName email walletAddress')
      .sort({ createdAt: -1 });

    res.json(artworks);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST api/artworks/migrate/fix-ipfs-urls
// @desc   Fix IPFS directory URLs to point to actual image files
// @access   Private (Admin only)
router.post('/migrate/fix-ipfs-urls', [auth, adminAuth], async (req, res) => {
  try {
    const axios = require('axios');
    const artworks = await Artwork.find({});
    const IPFS_GATEWAY = process.env.IPFS_GATEWAY || 'https://brown-casual-smelt-478.mypinata.cloud/ipfs/';
    const results = [];

    for (const artwork of artworks) {
      if (!artwork.ipfsHash) continue;

      try {
        // check if current URL returns an image or a directory listing
        const testUrl = `${IPFS_GATEWAY}${artwork.ipfsHash}`;
        const headResponse = await axios.head(testUrl, {
          maxRedirects: 5,
          validateStatus: () => true
        });

        // if it's already an image, skip
        if (headResponse.headers['content-type']?.startsWith('image/')) {
          results.push({ id: artwork._id, status: 'already-fixed', url: testUrl });
          continue;
        }

        // fetch directory listing and find image file
        const dirResponse = await axios.get(`${testUrl}/`, { maxRedirects: 5 });
        const html = dirResponse.data;

        // extract image file paths from directory listing
        const imageMatch = html.match(/href="[^"]*\.(jpg|jpeg|png|gif|webp|bmp)"/gi);
        if (imageMatch && imageMatch.length > 0) {
          // get the deepest image path (last match is usually the actual file)
          let imagePath = imageMatch[imageMatch.length - 1]
            .replace('href="', '')
            .replace('"', '');

          // build full URL - imagePath might be relative or absolute
          let fullImageUrl;
          if (imagePath.startsWith('/ipfs/')) {
            fullImageUrl = `https://brown-casual-smelt-478.mypinata.cloud${imagePath}`;
          } else if (imagePath.startsWith('http')) {
            fullImageUrl = imagePath;
          } else {
            fullImageUrl = `${testUrl}/${imagePath}`;
          }

          // update artwork
          artwork.imageUrl = fullImageUrl;
          await artwork.save();
          results.push({ id: artwork._id, status: 'fixed', oldUrl: testUrl, newUrl: fullImageUrl });
        } else {
          results.push({ id: artwork._id, status: 'no-image-found', url: testUrl });
        }
      } catch (err) {
        results.push({ id: artwork._id, status: 'error', error: err.message });
      }
    }

    res.json({ msg: 'Migration complete', results });
  } catch (err) {
    console.error('Migration error:', err.message);
    res.status(500).json({ msg: 'Migration failed', error: err.message });
  }
});

// @route   POST api/artworks/:id/purchase
// @desc   Record artwork purchase (after blockchain transaction)
// @access   Private
router.post('/:id/purchase', auth, async (req, res) => {
  try {
    const { transactionHash, buyerWallet, price } = req.body;

    const artwork = await Artwork.findById(req.params.id);
    if (!artwork) {
      return res.status(404).json({ msg: 'Artwork not found' });
    }

    if (!artwork.isForSale) {
      return res.status(400).json({ msg: 'Artwork is not for sale' });
    }

    // get buyer user
    const buyer = await User.findById(req.user.id);
    if (!buyer) {
      return res.status(404).json({ msg: 'Buyer not found' });
    }

    // prevent self-purchase: check if buyer is the current owner or original creator
    if (artwork.owner.toString() === req.user.id) {
      return res.status(400).json({ msg: 'You cannot purchase your own artwork' });
    }
    if (buyer.walletAddress && artwork.ownerWalletAddress &&
        buyer.walletAddress.toLowerCase() === artwork.ownerWalletAddress.toLowerCase()) {
      return res.status(400).json({ msg: 'You cannot purchase your own artwork' });
    }

    // get seller (previous owner) — also use their wallet as fallback if ownerWalletAddress is missing
    const seller = await User.findById(artwork.owner);
    const sellerWallet = artwork.ownerWalletAddress || seller?.walletAddress;

    // if seller has no wallet address, we cannot safely complete the purchase
    if (!sellerWallet) {
      return res.status(400).json({ msg: 'Seller has no wallet address linked. Ask them to connect their wallet.' });
    }

    // record transaction
    const transaction = new Transaction({
      type: 'artwork_sold',
      artworkId: artwork._id,
      fromUser: artwork.owner,
      fromWallet: sellerWallet,
      toUser: req.user.id,
      toWallet: buyerWallet || buyer.walletAddress,
      amount: price || artwork.price,
      currency: artwork.currency || 'ETH',
      transactionHash: transactionHash,
      metadata: {
        title: artwork.title,
        artist: artwork.artist,
        previousOwner: seller?.fullName || 'Unknown',
        newOwner: buyer.fullName,
      },
    });
    await transaction.save();

    // update artwork ownership
    const previousOwner = artwork.owner;
    artwork.owner = req.user.id;
    artwork.ownerWalletAddress = buyerWallet || buyer.walletAddress;
    // ensure creatorWalletAddress is preserved if it was missing
    if (!artwork.creatorWalletAddress && sellerWallet) {
      artwork.creatorWalletAddress = sellerWallet;
    }
    artwork.isForSale = false;
    artwork.price = parseFloat(price) || artwork.price; // keep the actual paid price
    await artwork.save();

    res.json({
      msg: 'Purchase recorded successfully',
      artwork,
      transaction: {
        id: transaction._id,
        hash: transactionHash,
        amount: price,
      },
    });
  } catch (err) {
    console.error('Purchase error:', err.message);
    res.status(500).json({ msg: 'Purchase failed', error: err.message });
  }
});

// @route   GET api/artworks/:id/purchase-info
// @desc   Get purchase info for an artwork (price, seller, etc.)
// @access   Public
router.get('/:id/purchase-info', async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id)
      .populate('owner', 'fullName email walletAddress');

    if (!artwork) {
      return res.status(404).json({ msg: 'Artwork not found' });
    }

    res.json({
      id: artwork._id,
      title: artwork.title,
      artist: artwork.artist,
      price: artwork.price,
      currency: artwork.currency || 'ETH',
      isForSale: artwork.isForSale,
      approved: artwork.approved,
      seller: artwork.owner ? {
        name: artwork.owner.fullName,
        wallet: artwork.owner.walletAddress,
      } : null,
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
