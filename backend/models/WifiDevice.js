import mongoose from 'mongoose';

const wifiDeviceSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  wifiAccountId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WifiAccount',
    required: true,
    index: true,
  },
  deviceId: {
    type: String,
    required: true,
    trim: true,
  },
  deviceName: {
    type: String,
    default: 'Unknown Device',
    trim: true,
  },
  macAddress: {
    type: String,
    trim: true,
    uppercase: true,
    default: '',
    index: true,
  },
  isGatewayValidated: {
    type: Boolean,
    default: false,
  },
  ipAddress: {
    type: String,
    default: '',
  },
  gatewaySessionId: {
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
  status: {
    type: String,
    enum: ['active', 'disconnected', 'revoked'],
    default: 'active',
    index: true,
  },
  lastSeenAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

wifiDeviceSchema.index({ wifiAccountId: 1, deviceId: 1 }, { unique: true });

const WifiDevice = mongoose.model('WifiDevice', wifiDeviceSchema);
export default WifiDevice;
