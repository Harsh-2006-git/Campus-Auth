import StudentProfile, { mapToLegacyProfile, saveOrUpdateSubModels, updateSubModels } from '../models/StudentProfile.js';
import StudentPersonal from '../models/student/Personal.js';
import StudentAddress from '../models/student/Address.js';
import StudentBank from '../models/student/Bank.js';
import StudentAcademic from '../models/student/Academic.js';
import StudentDocuments from '../models/student/Documents.js';
import User from '../models/User.js';
import jwt from 'jsonwebtoken';

export const submitProfile = async (req, res) => {
  try {
    const userId = req.user.userId; // From auth middleware
    const profileData = req.body;

    // Check if profile already exists
    let profile = await StudentProfile.findOne({ userId });

    if (profile) {
      return res.status(400).json({ success: false, message: 'Profile already submitted.' });
    }

    // Intelligent Education Logic
    const batch = profileData.admissionDetails?.batch;
    const branch = profileData.admissionDetails?.branch;
    const department = profileData.admissionDetails?.department;

    let educationArr = [];
    if (batch && branch) {
      let startYear, endYear;
      if (batch.includes("-")) {
        const parts = batch.split("-").map(Number);
        startYear = parts[0];
        endYear = parts[1];
      } else {
        endYear = parseInt(batch);
        startYear = endYear - 4;
      }
      const durationYears = Math.abs(endYear - startYear);
      const sems = durationYears * 2;
      const durationLabel = `${durationYears} Year${durationYears > 1 ? 's' : ''}`;

      // Intelligent Program Detection
      let programme = "B.Tech";
      let degreeType = "Bachelor of Technology";

      const branchLower = branch.toLowerCase();
      if (branchLower.includes("mca")) {
        programme = durationYears === 2 ? "MCA-2Y" : "MCA-3Y";
        degreeType = "Master of Computer Applications";
      } else if (branchLower.includes("mba")) {
        programme = "MBA";
        degreeType = "Master of Business Administration";
      } else if (branchLower.includes("m.tech") || branchLower.includes("master of technology")) {
        programme = "M.Tech";
        degreeType = "Master of Technology";
      } else if (branchLower.includes("b.arch") || branchLower.includes("architecture")) {
        programme = "B.Arch";
        degreeType = "Bachelor of Architecture";
      } else {
        // Fallback to duration heuristics
        if (durationYears === 2) {
          programme = "M.Tech";
          degreeType = "Master of Technology";
        } else if (durationYears === 5) {
          programme = "B.Arch";
          degreeType = "Bachelor of Architecture";
        }
      }

      educationArr = [{
        degreeType: degreeType,
        programme,
        stream: branch,
        department: department || null,
        institution: "Madhav Institute of Technology and Science (MITS), Gwalior",
        from: `${startYear}-08-01`,
        to: `${endYear}-05-30`,
        duration: durationLabel,
        semesters: sems,
        gpa: "",
      }];
    }

    // Merge generated education array
    const fullProfileData = {
      ...profileData,
      education: educationArr
    };

    // Save sub-models and get their ids
    const subRefs = await saveOrUpdateSubModels(userId, fullProfileData);

    // Create main profile with subfolder references
    profile = new StudentProfile({
      userId,
      ...subRefs
    });

    await profile.save();

    // Update user status
    const user = await User.findByIdAndUpdate(userId, { isProfileComplete: true }, { new: true });

    // Generate NEW unrestricted token
    const token = jwt.sign(
      { 
        userId: user._id, 
        role: user.role,
        isProfileComplete: true,
        restricted: false
      },
      process.env.JWT_SECRET || 'secretkey',
      { expiresIn: '7d' }
    );

    const populatedProfile = await StudentProfile.findById(profile._id)
      .populate('personal')
      .populate('address')
      .populate('bank')
      .populate('academic')
      .populate('documents');

    res.status(201).json({
      success: true,
      message: 'Profile submitted successfully.',
      token, // Return the fresh token
      user,
      profile: mapToLegacyProfile(populatedProfile)
    });
  } catch (error) {
    console.error('Error submitting profile:', error);
    res.status(500).json({ success: false, message: 'Server error while submitting profile.' });
  }
};

export const getProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    let profile = await StudentProfile.findOne({ userId })
      .populate('personal')
      .populate('address')
      .populate('bank')
      .populate('academic')
      .populate('documents');

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found.' });
    }

    let legacyProfile = mapToLegacyProfile(profile);

    // Auto-heal/migrate legacy data if missing
    let needsUpdate = false;
    
    // 1. Contact Info Migration
    if (!legacyProfile.contactInfo.city && legacyProfile.contactInfo.permanentCity) {
      legacyProfile.contactInfo.city = legacyProfile.contactInfo.permanentCity;
      needsUpdate = true;
    }
    if (!legacyProfile.contactInfo.state && legacyProfile.contactInfo.permanentState) {
      legacyProfile.contactInfo.state = legacyProfile.contactInfo.permanentState;
      needsUpdate = true;
    }
    if (!legacyProfile.contactInfo.pinCode && legacyProfile.contactInfo.permanentPincode) {
      legacyProfile.contactInfo.pinCode = legacyProfile.contactInfo.permanentPincode;
      needsUpdate = true;
    }
    if (!legacyProfile.contactInfo.mobileNumber && legacyProfile.contactInfo.personalContact) {
      legacyProfile.contactInfo.mobileNumber = legacyProfile.contactInfo.personalContact;
      needsUpdate = true;
    }

    // 2. Academic History Migration (from flat to nested)
    if (!legacyProfile.academicHistory.tenth.schoolName && legacyProfile.academicHistory.tenthSchool) {
      legacyProfile.academicHistory.tenth.schoolName = legacyProfile.academicHistory.tenthSchool;
      legacyProfile.academicHistory.tenth.percentage = legacyProfile.academicHistory.tenthPercentage;
      needsUpdate = true;
    }
    if (!legacyProfile.academicHistory.twelfth.schoolName && legacyProfile.academicHistory.twelfthSchool) {
      legacyProfile.academicHistory.twelfth.schoolName = legacyProfile.academicHistory.twelfthSchool;
      legacyProfile.academicHistory.twelfth.percentage = legacyProfile.academicHistory.twelfthPercentage;
      needsUpdate = true;
    }

    // 3. Admission Details Migration
    if (!legacyProfile.admissionDetails.courseName && legacyProfile.admissionDetails.course) {
      legacyProfile.admissionDetails.courseName = legacyProfile.admissionDetails.course;
      needsUpdate = true;
    }

    if (needsUpdate) {
      await saveOrUpdateSubModels(userId, legacyProfile);
      // Refetch updated populated profile
      profile = await StudentProfile.findOne({ userId })
        .populate('personal')
        .populate('address')
        .populate('bank')
        .populate('academic')
        .populate('documents');
      legacyProfile = mapToLegacyProfile(profile);
    }

    res.status(200).json({ success: true, profile: legacyProfile });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    const updateData = req.body;

    let profile = await StudentProfile.findOne({ userId });
    if (!profile) {
      const refs = await saveOrUpdateSubModels(userId, updateData);
      profile = new StudentProfile({
        userId,
        ...refs
      });
      await profile.save();
    } else {
      await updateSubModels(userId, updateData);
      
      // Ensure references are set in the main profile (in case they weren't before)
      const personalDoc = await StudentPersonal.findOne({ userId });
      const addressDoc = await StudentAddress.findOne({ userId });
      const bankDoc = await StudentBank.findOne({ userId });
      const academicDoc = await StudentAcademic.findOne({ userId });
      const documentsDoc = await StudentDocuments.findOne({ userId });

      profile.personal = personalDoc?._id || profile.personal;
      profile.address = addressDoc?._id || profile.address;
      profile.bank = bankDoc?._id || profile.bank;
      profile.academic = academicDoc?._id || profile.academic;
      profile.documents = documentsDoc?._id || profile.documents;
      await profile.save();
    }

    const populatedProfile = await StudentProfile.findOne({ userId })
      .populate('personal')
      .populate('address')
      .populate('bank')
      .populate('academic')
      .populate('documents');

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      profile: mapToLegacyProfile(populatedProfile)
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ success: false, message: 'Server error while updating profile.' });
  }
};

// Admin Methods
export const getAllStudents = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', branch = '', batch = '' } = req.query;
    const query = {};

    let userIdsToFilter = null;

    if (search) {
      const matchingPersonals = await StudentPersonal.find({
        $or: [
          { 'fullName.firstName': { $regex: search, $options: 'i' } },
          { 'fullName.lastName': { $regex: search, $options: 'i' } }
        ]
      }).select('userId');
      
      const matchingAddresses = await StudentAddress.find({
        'contactInfo.collegeEmail': { $regex: search, $options: 'i' }
      }).select('userId');
      
      const matchingAcademics = await StudentAcademic.find({
        'admissionDetails.enrollmentNumber': { $regex: search, $options: 'i' }
      }).select('userId');
      
      const searchIds = [
        ...matchingPersonals.map(p => p.userId.toString()),
        ...matchingAddresses.map(a => a.userId.toString()),
        ...matchingAcademics.map(ac => ac.userId.toString())
      ];
      
      userIdsToFilter = searchIds;
    }

    if (branch) {
      const matchingAcademics = await StudentAcademic.find({
        'admissionDetails.branch': branch
      }).select('userId');
      const branchIds = matchingAcademics.map(ac => ac.userId.toString());
      if (userIdsToFilter === null) {
        userIdsToFilter = branchIds;
      } else {
        userIdsToFilter = userIdsToFilter.filter(id => branchIds.includes(id));
      }
    }

    if (batch) {
      const matchingAcademics = await StudentAcademic.find({
        'admissionDetails.academicYear': batch
      }).select('userId');
      const batchIds = matchingAcademics.map(ac => ac.userId.toString());
      if (userIdsToFilter === null) {
        userIdsToFilter = batchIds;
      } else {
        userIdsToFilter = userIdsToFilter.filter(id => batchIds.includes(id));
      }
    }

    if (userIdsToFilter !== null) {
      query.userId = { $in: userIdsToFilter };
    }

    const students = await StudentProfile.find(query)
      .populate('personal')
      .populate('address')
      .populate('bank')
      .populate('academic')
      .populate('documents')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const count = await StudentProfile.countDocuments(query);
    const legacyStudents = students.map(s => mapToLegacyProfile(s));

    res.status(200).json({
      success: true,
      students: legacyStudents,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      totalStudents: count
    });
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({ success: false, message: 'Server error fetching students.' });
  }
};

export const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const profile = await StudentProfile.findById(id);

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }

    // Delete user account as well
    await User.findByIdAndDelete(profile.userId);

    // Delete sub-models
    await StudentPersonal.deleteMany({ userId: profile.userId });
    await StudentAddress.deleteMany({ userId: profile.userId });
    await StudentBank.deleteMany({ userId: profile.userId });
    await StudentAcademic.deleteMany({ userId: profile.userId });
    await StudentDocuments.deleteMany({ userId: profile.userId });

    // Delete main profile
    await StudentProfile.findByIdAndDelete(id);

    res.status(200).json({ success: true, message: 'Student and associated account deleted successfully.' });
  } catch (error) {
    console.error('Error deleting student:', error);
    res.status(500).json({ success: false, message: 'Server error deleting student.' });
  }
};

export const updateStudentByAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    let profile = await StudentProfile.findById(id);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    // Update sub-models
    await updateSubModels(profile.userId, updateData);

    // Ensure references are set in the main profile (in case they weren't before)
    const personalDoc = await StudentPersonal.findOne({ userId: profile.userId });
    const addressDoc = await StudentAddress.findOne({ userId: profile.userId });
    const bankDoc = await StudentBank.findOne({ userId: profile.userId });
    const academicDoc = await StudentAcademic.findOne({ userId: profile.userId });
    const documentsDoc = await StudentDocuments.findOne({ userId: profile.userId });

    profile.personal = personalDoc?._id || profile.personal;
    profile.address = addressDoc?._id || profile.address;
    profile.bank = bankDoc?._id || profile.bank;
    profile.academic = academicDoc?._id || profile.academic;
    profile.documents = documentsDoc?._id || profile.documents;
    await profile.save();

    const populatedProfile = await StudentProfile.findById(id)
      .populate('personal')
      .populate('address')
      .populate('bank')
      .populate('academic')
      .populate('documents');

    res.status(200).json({
      success: true,
      message: 'Student record updated successfully.',
      profile: mapToLegacyProfile(populatedProfile)
    });
  } catch (error) {
    console.error('Error updating student record:', error);
    res.status(500).json({ success: false, message: 'Server error while updating student.' });
  }
};
