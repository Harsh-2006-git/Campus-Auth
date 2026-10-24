import mongoose from 'mongoose';

const bankSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  bankDetails: {
    accountHolderName: String,
    bankName: String,
    accountNumber: String,
    ifscCode: String,
    branch: String
  }
}, {
  timestamps: true
});

const StudentBank = mongoose.model('StudentBank', bankSchema);
export default StudentBank;
