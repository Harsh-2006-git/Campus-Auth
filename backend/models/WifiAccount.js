import mongoose from 'mongoose';

const wifiAccountSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  },
  studentId: {
    type: String,
    required: true,
    trim: true,
    uppercase: true,
    index: true,
  },
  wifiUsername: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true,
    index: true,
  },
  wifiPasswordHash: {
    type: String,
    required: true,
    select: false,
  },
  wifiStatus: {
    type: String,
    enum: ['active', 'suspended', 'blocked', 'revoked', 'expired'],
    default: 'active',
    index: true,
  },
  maxDevices: {
    type: Number,
    default: 2,
    min: 1,
    max: 10,
  },
  expiresAt: {
    type: Date,
    default: null,
  },
  lastPasswordResetAt: {
    type: Date,
    default: Date.now,
  },
  lastSyncedAt: {
    type: Date,
    default: null,
  },
  radiusSyncStatus: {
    type: String,
    enum: ['synced', 'pending', 'failed'],
    default: 'pending',
  },
  radiusSyncError: {
    type: String,
    default: '',
  },
  statusReason: {
    type: String,
    default: '',
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
}, {
  timestamps: true,
  toJSON: {
    transform: (_doc, ret) => {
      delete ret.wifiPasswordHash;
      return ret;
    },
  },
});

const WifiAccount = mongoose.model('WifiAccount', wifiAccountSchema);
export default WifiAccount;
