import mongoose from 'mongoose';

const systemSettingsSchema = new mongoose.Schema({
  key: {
    type: String,
    default: 'global',
    unique: true,
  },
  maxDevicesPerStudent: {
    type: Number,
    default: 2,
    min: 1,
    max: 10,
  },
  defaultExpirationDays: {
    type: Number,
    default: 365,
    min: 0, // 0 means no automatic expiry
  },
  sessionTimeoutSeconds: {
    type: Number,
    default: 28800, // 8 hours
    min: 300,
  },
  idleTimeoutSeconds: {
    type: Number,
    default: 1800, // 30 minutes
    min: 60,
  },
  passwordLength: {
    type: Number,
    default: 12,
    min: 10,
    max: 32,
  },
  requireInstituteDomain: {
    type: Boolean,
    default: false,
  },
  allowedStudentDomains: {
    type: [String],
    default: ['mitsgwl.ac.in'],
  },
  gatewayType: {
    type: String,
    enum: ['none', 'generic-http', 'mikrotik', 'unifi', 'omada', 'openwrt'],
    default: 'generic-http',
  },
  gatewayName: {
    type: String,
    default: 'MITS Campus Wi-Fi Gateway',
  },
  allowedRedirectHosts: {
    type: [String],
    default: ['localhost', '127.0.0.1'],
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
}, {
  timestamps: true,
});

systemSettingsSchema.statics.getSettings = async function () {
  let settings = await this.findOne({ key: 'global' });
  if (!settings) {
    settings = await this.create({ key: 'global' });
  }
  return settings;
};

const SystemSettings = mongoose.model('SystemSettings', systemSettingsSchema);
export default SystemSettings;
