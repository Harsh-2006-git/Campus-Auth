import mongoose from 'mongoose';

const personalSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  fullName: {
    firstName: String,
    middleName: String,
    lastName: String
  },
  gender: String,
  dob: Date,
  bloodGroup: String,
  nationality: String,
  category: String,
  religion: String,
  aadhaarNumber: String,
  photoUrl: String,
  familyDetails: {
    fatherName: String,
    fatherOccupation: String,
    fatherContact: String,
    motherName: String,
    motherOccupation: String,
    motherContact: String,
    guardianName: String,
    guardianContact: String
  }
}, {
  timestamps: true
});

const StudentPersonal = mongoose.model('StudentPersonal', personalSchema);
export default StudentPersonal;
