import mongoose from 'mongoose';
import crypto from 'crypto';

const applicationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: String,
  developerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  requestedFields: [{
    type: String // e.g., 'fullName.firstName', 'contactInfo.collegeEmail'
  }],
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'revoked'],
    default: 'pending'
  },
  clientId: {
    type: String,
    unique: true,
    sparse: true // Allows multiple pending apps to have no clientId
  },
  clientSecret: {
    type: String
  },
  redirectUris: [String],
  createdAt: {
    type: Date,
    default: Date.now
  },
  approvedAt: Date,
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, { timestamps: true });

// Generate credentials before saving if approved
applicationSchema.pre('save', async function() {
  if (this.status === 'approved' && !this.clientId) {
    this.clientId = crypto.randomBytes(16).toString('hex');
    this.clientSecret = crypto.randomBytes(32).toString('hex');
    this.approvedAt = new Date();
  }
});

const Application = mongoose.model('Application', applicationSchema);
export default Application;
