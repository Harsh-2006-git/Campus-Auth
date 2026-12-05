import mongoose from 'mongoose';

const authLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true,
  },
  wifiUsername: {
    type: String,
    default: '',
    index: true,
  },
  email: {
    type: String,
    default: '',
  },
  eventType: {
    type: String,
    enum: [
      'google_login',
      'portal_login',
      'radius_auth',
      'credential_generate',
      'credential_reset',
      'account_activate',
      'account_suspend',
      'account_block',
      'account_revoke',
      'device_disconnect',
      'gateway_error',
      'portal_logout',
    ],
    required: true,
    index: true,
  },
  success: {
    type: Boolean,
    required: true,
    index: true,
  },
  reason: {
    type: String,
    default: '',
  },
  ipAddress: {
    type: String,
    default: '',
  },
  macAddress: {
    type: String,
    default: '',
  },
  nasId: {
    type: String,
    default: '',
  },
  userAgent: {
    type: String,
    default: '',
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
}, {
  timestamps: false,
});

const AuthLog = mongoose.model('AuthLog', authLogSchema);
export default AuthLog;
