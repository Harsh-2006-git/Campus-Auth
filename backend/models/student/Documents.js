import mongoose from 'mongoose';

const documentsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  documents: {
    birthCertificate: String,
    aadhaarCard: String,
    passport: String,
    parentID: String,
    incomeCertificate: String,
    addressProof: String,
    admissionForm: String,
    entranceScorecard: String,
    allotmentLetter: String,
    tenthMarksheet: String,
    twelfthMarksheet: String,
    transferCertificate: String,
    migrationCertificate: String
  }
}, {
  timestamps: true
});

const StudentDocuments = mongoose.model('StudentDocuments', documentsSchema);
export default StudentDocuments;
