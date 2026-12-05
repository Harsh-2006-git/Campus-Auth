import mongoose from 'mongoose';

const gatewayNodeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  nasIdentifier: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  vendor: {
    type: String,
    enum: ['mikrotik', 'openwrt', 'unifi', 'omada', 'generic-http'],
    required: true,
  },
  ipAddress: {
    type: String,
    required: true,
    trim: true,
  },
  location: {
    type: String,
    default: '',
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active',
  },
  lastHeartbeatAt: {
    type: Date,
    default: Date.now,
  },
  registeredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
}, {
  timestamps: true,
});

const GatewayNode = mongoose.model('GatewayNode', gatewayNodeSchema);
export default GatewayNode;
