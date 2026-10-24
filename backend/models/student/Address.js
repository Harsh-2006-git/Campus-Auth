import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  contactInfo: {
    mobileNumber: String,
    alternateMobileNumber: String,
    personalEmail: String,
    collegeEmail: String,
    permanentAddress: String,
    currentAddress: String,
    city: String,
    state: String,
    pinCode: String
  }
}, {
  timestamps: true
});

const StudentAddress = mongoose.model('StudentAddress', addressSchema);
export default StudentAddress;
