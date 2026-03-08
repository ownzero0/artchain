const express = require('express');
const Rating = require('./Rating');
const Artwork = require('./Artwork');
const User = require('./User');
const auth = require('./auth');

const router = express.Router();

// @route   POST api/ratings
// @desc   Submit a rating for an artwork
// @access   Private
router.post('/', auth, async (req, res) => {
  const { artworkId, rating, comment } = req.body;

  try {
    // validation
    if (!artworkId || !rating) {
      return res.status(400).json({ msg: 'Please provide artworkId and rating' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ msg: 'Rating must be between 1 and 5' });
    }

    // check if artwork exists
    const artwork = await Artwork.findById(artworkId);
    if (!artwork) {
      return res.status(404).json({ msg: 'Artwork not found' });
    }

    // check if user already rated this artwork
    const existingRating = await Rating.findOne({
      artworkId,
      userId: req.user.id,
    });

    if (existingRating) {
      // update existing rating
      const oldRating = existingRating.rating;
      existingRating.rating = rating;
      existingRating.comment = comment;
      await existingRating.save();

      // update artwork rating
      artwork.ratingSum = artwork.ratingSum - oldRating + rating;
      artwork.averageRating = artwork.totalRatings > 0 ? artwork.ratingSum / artwork.totalRatings : 0;
      await artwork.save();

      return res.json({
        msg: 'Rating updated successfully',
        rating: existingRating,
        artworkAverageRating: artwork.averageRating,
      });
    }

    // get user info
    const user = await User.findById(req.user.id);

    // create new rating
    const newRating = new Rating({
      artworkId,
      userId: req.user.id,
      userWalletAddress: user.walletAddress,
      rating,
      comment,
    });

    await newRating.save();

    // update artwork rating
    artwork.totalRatings += 1;
    artwork.ratingSum += rating;
    artwork.averageRating = artwork.ratingSum / artwork.totalRatings;
    await artwork.save();

    res.status(201).json({
      msg: 'Rating submitted successfully',
      rating: newRating,
      artworkAverageRating: artwork.averageRating,
      artworkTotalRatings: artwork.totalRatings,
    });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Invalid artwork ID' });
    }
    res.status(500).send('Server error');
  }
});

// @route   GET api/ratings/artwork/:artworkId
// @desc   Get all ratings for an artwork
router.get('/artwork/:artworkId', async (req, res) => {
  try {
    const ratings = await Rating.find({ artworkId: req.params.artworkId })
      .populate('userId', 'fullName email walletAddress')
      .sort({ timestamp: -1 });

    res.json(ratings);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Invalid artwork ID' });
    }
    res.status(500).send('Server error');
  }
});

// @route   GET api/ratings/user/:userId
// @desc   Get all ratings by a user
router.get('/user/:userId', async (req, res) => {
  try {
    const ratings = await Rating.find({ userId: req.params.userId })
      .populate('artworkId', 'title artist imageUrl')
      .sort({ timestamp: -1 });

    res.json(ratings);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Invalid user ID' });
    }
    res.status(500).send('Server error');
  }
});

// @route   DELETE api/ratings/:id
// @desc   Delete a rating
// @access   Private (Owner only)
router.delete('/:id', auth, async (req, res) => {
  try {
    const rating = await Rating.findById(req.params.id);

    if (!rating) {
      return res.status(404).json({ msg: 'Rating not found' });
    }

    // check if user is the owner
    if (rating.userId.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Not authorized to delete this rating' });
    }

    // update artwork rating
    const artwork = await Artwork.findById(rating.artworkId);
    if (artwork) {
      artwork.totalRatings -= 1;
      artwork.ratingSum -= rating.rating;
      artwork.averageRating = artwork.totalRatings > 0 ? artwork.ratingSum / artwork.totalRatings : 0;
      await artwork.save();
    }

    await rating.deleteOne();

    res.json({ msg: 'Rating deleted successfully' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Rating not found' });
    }
    res.status(500).send('Server error');
  }
});

module.exports = router;
