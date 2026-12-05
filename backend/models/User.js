import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
  },
  name: {
    type: String,
    required: true,
  },
  enrollmentNumber: {
    type: String,
    default: '',
  },
  picture: {
    type: String,
  },
  googleId: {
    type: String,
    required: true,
    unique: true,
  },
  role: {
    type: String,
    enum: ['student', 'admin', 'faculty'],
    required: true,
  },
  isProfileComplete: {
    type: Boolean,
    default: false,
  },
  isEmailVerified: {
    type: Boolean,
    default: true,
  },
  passkeyHash: {
    type: String,
    select: false,
    index: true,
  },
  passkeyPrefix: {
    type: String,
    default: '',
  },
  passkeyIssuedAt: {
    type: Date,
  },
  passkeyExpiresAt: {
    type: Date,
  }
}, {
  timestamps: true,
  toJSON: {
    transform: (_doc, ret) => {
      delete ret.passkeyHash;
      return ret;
    }
  }
});

const User = mongoose.model('User', userSchema);
export default User;
