import mongoose from 'mongoose';

const wifiSessionSchema = new mongoose.Schema({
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
  wifiUsername: {
    type: String,
    required: true,
    index: true,
  },
  deviceId: {
    type: String,
    required: true,
  },
  deviceName: {
    type: String,
    default: 'Wi-Fi Client',
  },
  macAddress: {
    type: String,
    default: '',
    uppercase: true,
  },
  ipAddress: {
    type: String,
    default: '',
  },
  gatewaySessionId: {
    type: String,
    default: '',
    index: true,
  },
  nasIpAddress: {
    type: String,
    default: '',
  },
  nasId: {
    type: String,
    default: '',
  },
  startedAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  endedAt: {
    type: Date,
    default: null,
  },
  status: {
    type: String,
    enum: ['active', 'closed', 'terminated'],
    default: 'active',
    index: true,
  },
  terminateCause: {
    type: String,
    default: '',
  },
  bytesIn: {
    type: Number,
    default: 0,
  },
  bytesOut: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
});

const WifiSession = mongoose.model('WifiSession', wifiSessionSchema);
export default WifiSession;
