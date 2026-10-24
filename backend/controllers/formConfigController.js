import FormConfig from '../models/FormConfig.js';

// Get current form configuration
export const getFormConfig = async (req, res) => {
  try {
    let config = await FormConfig.findOne({ formName: 'StudentOnboarding' });
    
    // Automatically reset config if the schema doesn't match current structure
    if (config) {
      const hasIdentity = config.sections.some(s => s.id === 'identity');
      const hasBank = config.sections.some(s => s.id === 'bank');
      const hasFamily = config.sections.some(s => s.id === 'family');
      const hasContact = config.sections.some(s => s.id === 'contact');
      const personalHasPhone = config.sections.find(s => s.id === 'personal')?.fields.some(f => f.id === 'phone');
      const personalHasCategory = config.sections.find(s => s.id === 'personal')?.fields.some(f => f.id === 'category');
      if (hasIdentity || !hasBank || !hasFamily || hasContact || !personalHasPhone || !personalHasCategory) {
        await FormConfig.deleteOne({ formName: 'StudentOnboarding' });
        config = null;
      }
    }
    
    // If no config exists, create a default one based on current onboarding structure
    if (!config) {
      config = await FormConfig.create({
        formName: 'StudentOnboarding',
        sections: [
          {
            id: 'personal',
            title: 'Basic Personal Information',
            icon: 'User',
            enabled: true,
            fields: [
              { id: 'fullName', label: 'Full Name', type: 'text', required: true, sectionId: 'personal' },
              { id: 'email', label: 'Email Address', type: 'email', required: true, sectionId: 'personal' },
              { id: 'enrollmentNumber', label: 'Enrollment Number', type: 'text', required: true, sectionId: 'personal' },
              { id: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female', 'Other'], required: true, sectionId: 'personal' },
              { id: 'dob', label: 'Date of Birth', type: 'date', required: true, sectionId: 'personal' },
              { id: 'bloodGroup', label: 'Blood Group', type: 'select', options: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], required: false, sectionId: 'personal' },
              { id: 'category', label: 'Category', type: 'select', options: ['GEN', 'OBC', 'SC', 'ST', 'EWS'], required: true, sectionId: 'personal' },
              { id: 'personalEmail', label: 'Personal Email', type: 'email', required: true, sectionId: 'personal' },
              { id: 'phone', label: 'Phone Number', type: 'text', required: true, sectionId: 'personal' }
            ]
          },
          {
            id: 'family',
            title: 'Family Details',
            icon: 'Users',
            enabled: true,
            fields: [
              { id: 'fatherName', label: 'Father Name', type: 'text', required: true, sectionId: 'family' },
              { id: 'fatherOccupation', label: 'Father Occupation', type: 'text', required: true, sectionId: 'family' },
              { id: 'fatherContact', label: 'Father Contact Number', type: 'text', required: true, sectionId: 'family' },
              { id: 'motherName', label: 'Mother Name', type: 'text', required: true, sectionId: 'family' },
              { id: 'motherOccupation', label: 'Mother Occupation', type: 'text', required: true, sectionId: 'family' },
              { id: 'motherContact', label: 'Mother Contact Number', type: 'text', required: true, sectionId: 'family' }
            ]
          },

          {
            id: 'academic',
            title: 'Academic Information',
            icon: 'GraduationCap',
            enabled: true,
            fields: [
              { id: 'course', label: 'Course', type: 'text', required: true, sectionId: 'academic' },
              { id: 'department', label: 'Department', type: 'text', required: true, sectionId: 'academic' },
              { id: 'branch', label: 'Branch', type: 'text', required: true, sectionId: 'academic' },
              { id: 'specialization', label: 'Specialization', type: 'text', required: false, sectionId: 'academic' },
              { id: 'semester', label: 'Semester', type: 'select', options: ['1', '2', '3', '4', '5', '6', '7', '8'], required: true, sectionId: 'academic' },
              { id: 'section', label: 'Section', type: 'text', required: false, sectionId: 'academic' },
              { id: 'batch', label: 'Batch', type: 'text', required: true, sectionId: 'academic' },
              { id: 'academicYear', label: 'Academic Year', type: 'text', required: true, sectionId: 'academic' },
              { id: 'session', label: 'Session', type: 'text', required: false, sectionId: 'academic' },
              { id: 'admissionYear', label: 'Admission Year', type: 'text', required: true, sectionId: 'academic' },
              { id: 'expectedGraduation', label: 'Expected Graduation Year', type: 'text', required: false, sectionId: 'academic' },
              { id: 'cgpa', label: 'Current CGPA', type: 'number', required: false, sectionId: 'academic' },
              { id: 'backlogs', label: 'Backlogs', type: 'number', required: false, sectionId: 'academic' }
            ]
          },

          {
            id: 'address',
            title: 'Address Information',
            icon: 'MapPin',
            enabled: true,
            fields: [
              { id: 'pAddress1', label: 'Permanent Address Line 1', type: 'text', required: true, sectionId: 'address' },
              { id: 'pAddress2', label: 'Permanent Address Line 2', type: 'text', required: false, sectionId: 'address' },
              { id: 'pCity', label: 'Permanent City', type: 'text', required: true, sectionId: 'address' },
              { id: 'pDistrict', label: 'Permanent District', type: 'text', required: true, sectionId: 'address' },
              { id: 'pState', label: 'Permanent State', type: 'text', required: true, sectionId: 'address' },
              { id: 'pCountry', label: 'Permanent Country', type: 'text', required: true, sectionId: 'address' },
              { id: 'pPincode', label: 'Permanent Pincode', type: 'text', required: true, sectionId: 'address' },
              { id: 'cAddress1', label: 'Current Address Line 1', type: 'text', required: true, sectionId: 'address' },
              { id: 'cAddress2', label: 'Current Address Line 2', type: 'text', required: false, sectionId: 'address' },
              { id: 'cCity', label: 'Current City', type: 'text', required: true, sectionId: 'address' },
              { id: 'cDistrict', label: 'Current District', type: 'text', required: true, sectionId: 'address' },
              { id: 'cState', label: 'Current State', type: 'text', required: true, sectionId: 'address' },
              { id: 'cCountry', label: 'Current Country', type: 'text', required: true, sectionId: 'address' },
              { id: 'cPincode', label: 'Current Pincode', type: 'text', required: true, sectionId: 'address' }
            ]
          },
          {
            id: 'bank',
            title: 'Bank Account Details',
            icon: 'CreditCard',
            enabled: true,
            fields: [
              { id: 'accountHolderName', label: 'Account Holder Name', type: 'text', required: true, sectionId: 'bank' },
              { id: 'bankName', label: 'Bank Name', type: 'text', required: true, sectionId: 'bank' },
              { id: 'accountNumber', label: 'Account Number', type: 'text', required: true, sectionId: 'bank' },
              { id: 'ifscCode', label: 'IFSC Code', type: 'text', required: true, sectionId: 'bank' },
              { id: 'branch', label: 'Branch Name', type: 'text', required: true, sectionId: 'bank' }
            ]
          },
          {
            id: 'uploads',
            title: 'Documents & Uploads',
            icon: 'Upload',
            enabled: true,
            fields: [
              { id: 'profilePhoto', label: 'Profile Photo', type: 'file', required: true, sectionId: 'uploads' },
              { id: 'signaturePhoto', label: 'Signature Photo', type: 'file', required: true, sectionId: 'uploads' }
            ]
          }
        ]
      });
    }
    
    res.status(200).json({ success: true, config });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update form configuration (Admin only)
export const updateFormConfig = async (req, res) => {
  try {
    const { sections } = req.body;
    
    const config = await FormConfig.findOneAndUpdate(
      { formName: 'StudentOnboarding' },
      { sections, lastUpdatedBy: req.user.userId },
      { new: true, upsert: true }
    );
    
    res.status(200).json({ success: true, config });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
