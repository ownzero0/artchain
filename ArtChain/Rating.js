const mongoose = require('mongoose');

const RatingSchema = new mongoose.Schema({
  artworkId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Artwork',
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  userWalletAddress: {
    type: String,
    trim: true,
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
  },
  comment: {
    type: String,
    trim: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
}, { timestamps: true });

// indexes
RatingSchema.index({ artworkId: 1, userId: 1 }, { unique: true });
RatingSchema.index({ artworkId: 1 });
RatingSchema.index({ timestamp: -1 });

module.exports = mongoose.model('Rating', RatingSchema);
