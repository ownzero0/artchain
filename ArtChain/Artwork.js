                                                                  const mongoose = require('mongoose');

const ArtworkSchema = new mongoose.Schema({
  // basic Info
  title: {
    type: String,
    required: true,
    trim: true,
  },
  artist: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    required: true,
  },
  period: {
    type: String,
    trim: true,
  },
  collection: {
    type: String,
    trim: true,
  },

  // media (IPFS Storage)
  imageUrl: {
    type: String,
    required: true,
  },
  ipfsHash: {
    type: String,
    required: true,
  },
  imageFingerprint: {
    type: String,
  },

  // ownership
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  ownerWalletAddress: {
    type: String,
    trim: true,
  },
  creatorWalletAddress: {
    type: String,
    trim: true,
  },

  // verification
  aiVerified: {
    type: Boolean,
    default: false,
  },
  verificationScore: {
    type: Number,
    min: 0,
    max: 100,
  },
  verificationData: {
    fingerprint: String,
    plagiarismCheck: Boolean,
    similarImages: [String],
    verificationTimestamp: Date,
    brushstrokeScore: Number,
    colorConsistencyScore: Number,
    compositionScore: Number,
    textureScore: Number,
    historicalAccuracyScore: Number,
  },

  // blockchain Integration
  onChainId: {
    type: Number,
  },
  blockchainTxHash: {
    type: String,
  },

  // marketplace
  isForSale: {
    type: Boolean,
    default: false,
  },
  price: {
    type: Number,
    min: 0,
  },
  currency: {
    type: String,
    default: 'ETH',
  },

  // status
  approved: {
    type: Boolean,
    default: false,
  },
  rejected: {
    type: Boolean,
    default: false,
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  rejectedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  approvalDate: Date,
  rejectionReason: String,

  // ratings
  totalRatings: {
    type: Number,
    default: 0,
  },
  averageRating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5,
  },
  ratingSum: {
    type: Number,
    default: 0,
  },

  // metadata
  timestamp: {
    type: Date,
    default: Date.now,
  },
  viewCount: {
    type: Number,
    default: 0,
  },
}, { timestamps: true });

// indexes
ArtworkSchema.index({ owner: 1 });
ArtworkSchema.index({ ownerWalletAddress: 1 });
ArtworkSchema.index({ title: 'text', artist: 'text' });
ArtworkSchema.index({ isForSale: 1 });
ArtworkSchema.index({ approved: 1 });
ArtworkSchema.index({ aiVerified: 1 });
ArtworkSchema.index({ createdAt: -1 });

// method to update rating average
ArtworkSchema.methods.updateRating = function (newRating, isNewRating = true) {
  if (isNewRating) {
    this.totalRatings += 1;
    this.ratingSum += newRating;
  }
  this.averageRating = this.totalRatings > 0 ? this.ratingSum / this.totalRatings : 0;
};

module.exports = mongoose.model('Artwork', ArtworkSchema);
