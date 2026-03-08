const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  // basic info
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
  },
  fullName: {
    type: String,
    required: true,
    trim: true,
  },

  // blockchain integration
  walletAddress: {
    type: String,
    unique: true,
    sparse: true,
    lowercase: true,
    trim: true,
  },

  // kyc verification
  kycVerified: {
    type: Boolean,
    default: false,
  },
  kycStatus: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending',
  },
  kycDocuments: {
    folderIPFS: String,      // CID of the Pinata folder containing both documents
    folderUrl: String,       // gateway URL to the folder
    idImageIPFS: String,
    selfieImageIPFS: String,
    idImageUrl: String,
    selfieImageUrl: String,
    documentType: String,
    verificationResult: mongoose.Schema.Types.Mixed,
    ipfsData: mongoose.Schema.Types.Mixed,
    submittedAt: Date,
    verifiedAt: Date,
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    rejectionReason: String,
  },

  // user role & status
  isAdmin: {
    type: Boolean,
    default: false,
  },
  role: {
    type: String,
    enum: ['user', 'moderator', 'admin'],
    default: 'user',
  },
  status: {
    type: String,
    enum: ['active', 'banned', 'suspended'],
    default: 'active',
  },
  banReason: String,
  bannedAt: Date,
  bannedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },

  // warnings system
  warnings: [
    {
      date: {
        type: Date,
        default: Date.now,
      },
      adminId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      reason: String,
    },
  ],

  // activity tracking
  joinDate: {
    type: Date,
    default: Date.now,
  },
  lastLogin: Date,
  loginCount: {
    type: Number,
    default: 0,
  },

  // session management
  sessionId: String,
  lastSessionAt: Date,
}, { timestamps: true });

// indexes
UserSchema.index({ email: 1 });
UserSchema.index({ walletAddress: 1 }, { sparse: true });
UserSchema.index({ kycVerified: 1 });
UserSchema.index({ status: 1 });
UserSchema.index({ isAdmin: 1 });

// hash password before saving
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// method to compare password
UserSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);
