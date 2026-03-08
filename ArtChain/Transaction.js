const mongoose = require('mongoose');

const TransactionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['artwork_registered', 'artwork_sold', 'kyc_verified'],
    required: true,
  },
  artworkId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Artwork',
  },
  fromUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  toUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  fromWallet: {
    type: String,
    trim: true,
  },
  toWallet: {
    type: String,
    trim: true,
  },
  amount: {
    type: Number,
    min: 0,
  },
  currency: {
    type: String,
    default: 'ETH',
  },
  blockchainTxHash: {
    type: String,
    trim: true,
  },
  blockNumber: {
    type: Number,
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
}, { timestamps: true });

// indexes
TransactionSchema.index({ type: 1 });
TransactionSchema.index({ artworkId: 1 });
TransactionSchema.index({ fromUser: 1 });
TransactionSchema.index({ toUser: 1 });
TransactionSchema.index({ timestamp: -1 });

module.exports = mongoose.model('Transaction', TransactionSchema);
