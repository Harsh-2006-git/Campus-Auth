import mongoose from 'mongoose';
import StudentPersonal from './student/Personal.js';
import StudentAddress from './student/Address.js';
import StudentBank from './student/Bank.js';
import StudentAcademic from './student/Academic.js';
import StudentDocuments from './student/Documents.js';

const studentProfileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  personal: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'StudentPersonal'
  },
  address: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'StudentAddress'
  },
  bank: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'StudentBank'
  },
  academic: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'StudentAcademic'
  },
  documents: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'StudentDocuments'
  }
}, { 
  timestamps: true,
  strict: false // Allows dynamic fields added by admins to be saved
});

const StudentProfile = mongoose.model('StudentProfile', studentProfileSchema);

export const mapToLegacyProfile = (profile) => {
  if (!profile) return null;
  return {
    _id: profile._id,
    userId: profile.userId,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
    
    // Basic Personal Information
    fullName: profile.personal?.fullName || { firstName: '', middleName: '', lastName: '' },
    gender: profile.personal?.gender || '',
    dob: profile.personal?.dob,
    bloodGroup: profile.personal?.bloodGroup || '',
    nationality: profile.personal?.nationality || '',
    category: profile.personal?.category || '',
    religion: profile.personal?.religion || '',
    aadhaarNumber: profile.personal?.aadhaarNumber || '',
    photoUrl: profile.personal?.photoUrl || '',
    familyDetails: profile.personal?.familyDetails || {
      fatherName: '', fatherOccupation: '', fatherContact: '',
      motherName: '', motherOccupation: '', motherContact: '',
      guardianName: '', guardianContact: ''
    },

    // Contact Information
    contactInfo: profile.address?.contactInfo || {
      mobileNumber: '', alternateMobileNumber: '', personalEmail: '', collegeEmail: '',
      permanentAddress: '', currentAddress: '', city: '', state: '', pinCode: ''
    },

    // Bank Details
    bankDetails: profile.bank?.bankDetails || {
      accountHolderName: '', bankName: '', accountNumber: '', ifscCode: '', branch: ''
    },

    // Admission Details
    admissionDetails: profile.academic?.admissionDetails || {
      enrollmentNumber: '', admissionNumber: '', admissionDate: null, courseName: '',
      branch: '', academicYear: '', semester: '', session: '', modeOfAdmission: '',
      entranceExamRank: '', quota: ''
    },
    
    // Academic History
    academicHistory: profile.academic?.academicHistory || {
      tenth: { schoolName: '', board: '', percentage: '' },
      twelfth: { schoolName: '', board: '', percentage: '' },
      diploma: { schoolName: '', percentage: '' }
    },
    
    // University Education (Auto-generated)
    education: profile.academic?.education || [],

    // Documents (URLs to stored files)
    documents: profile.documents?.documents || {
      birthCertificate: '', aadhaarCard: '', passport: '', parentID: '',
      incomeCertificate: '', addressProof: '', admissionForm: '', entranceScorecard: '',
      allotmentLetter: '', tenthMarksheet: '', twelfthMarksheet: '', transferCertificate: '',
      migrationCertificate: ''
    }
  };
};

export const saveOrUpdateSubModels = async (userId, profileData) => {
  // 1. Personal
  const personalData = {
    userId,
    fullName: profileData.fullName,
    gender: profileData.gender,
    dob: profileData.dob,
    bloodGroup: profileData.bloodGroup,
    nationality: profileData.nationality,
    category: profileData.category,
    religion: profileData.religion,
    aadhaarNumber: profileData.aadhaarNumber,
    photoUrl: profileData.photoUrl,
    familyDetails: profileData.familyDetails
  };
  // Clean undefined keys
  Object.keys(personalData).forEach(key => personalData[key] === undefined && delete personalData[key]);
  const personalDoc = await StudentPersonal.findOneAndUpdate(
    { userId },
    { $set: personalData },
    { upsert: true, new: true }
  );

  // 2. Address
  const addressData = {
    userId,
    contactInfo: profileData.contactInfo
  };
  Object.keys(addressData).forEach(key => addressData[key] === undefined && delete addressData[key]);
  const addressDoc = await StudentAddress.findOneAndUpdate(
    { userId },
    { $set: addressData },
    { upsert: true, new: true }
  );

  // 3. Bank
  const bankData = {
    userId,
    bankDetails: profileData.bankDetails || {}
  };
  Object.keys(bankData).forEach(key => bankData[key] === undefined && delete bankData[key]);
  const bankDoc = await StudentBank.findOneAndUpdate(
    { userId },
    { $set: bankData },
    { upsert: true, new: true }
  );

  // 4. Academic
  const academicData = {
    userId,
    admissionDetails: profileData.admissionDetails,
    academicHistory: profileData.academicHistory,
    education: profileData.education
  };
  Object.keys(academicData).forEach(key => academicData[key] === undefined && delete academicData[key]);
  const academicDoc = await StudentAcademic.findOneAndUpdate(
    { userId },
    { $set: academicData },
    { upsert: true, new: true }
  );

  // 5. Documents
  const documentsData = {
    userId,
    documents: profileData.documents
  };
  Object.keys(documentsData).forEach(key => documentsData[key] === undefined && delete documentsData[key]);
  const documentsDoc = await StudentDocuments.findOneAndUpdate(
    { userId },
    { $set: documentsData },
    { upsert: true, new: true }
  );

  return {
    personal: personalDoc._id,
    address: addressDoc._id,
    bank: bankDoc._id,
    academic: academicDoc._id,
    documents: documentsDoc._id
  };
};

export const updateSubModels = async (userId, updateData) => {
  const personalUpdates = {};
  const addressUpdates = {};
  const bankUpdates = {};
  const academicUpdates = {};
  const documentsUpdates = {};

  for (const [key, value] of Object.entries(updateData)) {
    if (key.startsWith('contactInfo.')) {
      addressUpdates[key] = value;
    } else if (key === 'contactInfo') {
      addressUpdates['contactInfo'] = value;
    } else if (key.startsWith('bankDetails.')) {
      bankUpdates[key] = value;
    } else if (key === 'bankDetails') {
      bankUpdates['bankDetails'] = value;
    } else if (key.startsWith('admissionDetails.') || key.startsWith('academicHistory.') || key.startsWith('education.')) {
      academicUpdates[key] = value;
    } else if (key === 'admissionDetails' || key === 'academicHistory' || key === 'education') {
      academicUpdates[key] = value;
    } else if (key.startsWith('documents.')) {
      documentsUpdates[key] = value;
    } else if (key === 'documents') {
      documentsUpdates['documents'] = value;
    } else if (key !== 'userId' && key !== '_id' && key !== 'createdAt' && key !== 'updatedAt') {
      personalUpdates[key] = value;
    }
  }

  // Perform updates
  if (Object.keys(personalUpdates).length > 0) {
    await StudentPersonal.findOneAndUpdate({ userId }, { $set: personalUpdates }, { upsert: true });
  }
  if (Object.keys(addressUpdates).length > 0) {
    await StudentAddress.findOneAndUpdate({ userId }, { $set: addressUpdates }, { upsert: true });
  }
  if (Object.keys(bankUpdates).length > 0) {
    await StudentBank.findOneAndUpdate({ userId }, { $set: bankUpdates }, { upsert: true });
  }
  if (Object.keys(academicUpdates).length > 0) {
    await StudentAcademic.findOneAndUpdate({ userId }, { $set: academicUpdates }, { upsert: true });
  }
  if (Object.keys(documentsUpdates).length > 0) {
    await StudentDocuments.findOneAndUpdate({ userId }, { $set: documentsUpdates }, { upsert: true });
  }
};

export default StudentProfile;
