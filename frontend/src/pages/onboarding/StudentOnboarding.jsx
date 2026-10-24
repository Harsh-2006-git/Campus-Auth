import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, Users, Phone, School, BookOpen, Upload, 
  CheckCircle2, ChevronRight, ChevronLeft, AlertCircle,
  FileText, Camera, MapPin, Calendar, CreditCard,
  Building2, GraduationCap, Briefcase, Mail, List, X
} from 'lucide-react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { departments, getBranchesForDept, getProgramTypeLabel, getBranchInfo, departmentBranchMap } from '../../data/branches';

// Icon Map for dynamic sections
const IconMap = {
  User, Users, Phone, School, BookOpen, Upload, FileText, MapPin, Briefcase, List, CreditCard, GraduationCap, Mail
};

export default function StudentOnboarding() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formConfig, setFormConfig] = useState(null);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchConfig();
  }, []);

  // Save current step to localStorage on change
  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user') || localStorage.getItem('temp_user'));
    const userId = userData?._id || userData?.id || '';
    if (userId && currentStep) {
      localStorage.setItem(`onboarding_step_${userId}`, currentStep.toString());
    }
  }, [currentStep]);

  // Save formData draft to localStorage on change
  useEffect(() => {
    if (!formData || Object.keys(formData).length === 0) return;
    const userData = JSON.parse(localStorage.getItem('user') || localStorage.getItem('temp_user'));
    const userId = userData?._id || userData?.id || '';
    if (userId) {
      localStorage.setItem(`onboarding_draft_${userId}`, JSON.stringify(formData));
    }
  }, [formData]);

  // Auto-selection logic for single-option dropdowns
  useEffect(() => {
    if (!formData.academic) return;

    const courseMap = {
      "Bachelor of Technology": "B.Tech",
      "Master of Technology": "M.Tech",
      "Master of Business Administration": "MBA",
      "Master of Computer Applications": "MCA",
      "Bachelor of Architecture": "B.Arch",
      "Master of Urban Planning": "MUP"
    };

    const selectedCourse = formData.academic.course;
    const selectedProg = courseMap[selectedCourse];
    const selectedDept = formData.academic.department;

    // 1. Auto-select Department if only one exists for selected course
    if (selectedCourse && !selectedDept) {
      const filteredDepts = departments.filter(dept => {
        const deptBranches = getBranchesForDept(dept);
        return deptBranches.some(b => b.program.startsWith(selectedProg));
      });
      if (filteredDepts.length === 1) {
        setFormData(prev => ({
          ...prev,
          academic: { ...prev.academic, department: filteredDepts[0] }
        }));
      }
    }

    // 3. Smart Auto-fetch from Enrollment Number
    if (formData.identity?.enrollmentNumber && !formData.academic?.branch) {
      const enr = formData.identity.enrollmentNumber.toUpperCase();
      // Pattern: [Program Prefix][Branch Code][Year]... (e.g., BTIT24O1058)
      // We look for branch codes in the enrollment string
      let detectedBranchInfo = null;
      let detectedDept = null;

      for (const [dept, branchList] of Object.entries(departmentBranchMap)) {
        const found = branchList.find(b => enr.includes(b.id));
        if (found) {
          detectedBranchInfo = found;
          detectedDept = dept;
          break;
        }
      }

      if (detectedBranchInfo) {
        const currentYear = new Date().getFullYear();
        // Extract year from enrollment (e.g., '24' from BTIT24...)
        const yearMatch = enr.match(/\d{2}/);
        const admissionYear = yearMatch ? `20${yearMatch[0]}` : currentYear.toString();
        const durationYears = parseInt(detectedBranchInfo.duration) || 4;
        const degreeType = getProgramTypeLabel(detectedBranchInfo.program);

        setFormData(prev => ({
          ...prev,
          academic: { 
            ...prev.academic, 
            course: degreeType,
            department: detectedDept,
            branch: detectedBranchInfo.name,
            batch: `${admissionYear}-${parseInt(admissionYear) + durationYears}`,
            admissionYear: admissionYear,
            expectedGraduation: (parseInt(admissionYear) + durationYears).toString(),
            semester: '1' // Default to 1st sem for new students
          }
        }));
      }
    }
  }, [formData.academic?.course, formData.academic?.department, formData.identity?.enrollmentNumber]);

  const fetchConfig = async () => {
    try {
      const response = await axios.get('http://localhost:3031/api/config/onboarding');
      const userData = JSON.parse(localStorage.getItem('user') || localStorage.getItem('temp_user'));
      const userEmail = userData?.email || userData?.googleEmail || userData?.result?.email || userData?.user?.email || '';
      
      if (response.data.success) {
        const config = response.data.config;
        const enabledSections = config.sections.filter(s => s.enabled);
        setFormConfig({ ...config, sections: enabledSections });
        
        // Parsing Google Name: "BTIT24O1058 Harsh Manmode" or "Harsh Manmode"
        const nameParts = userData?.name ? userData.name.trim().split(/\s+/) : [];
        let enrollment = '';
        let fullNameStr = '';

        if (nameParts.length > 0) {
          const firstPart = nameParts[0];
          // If first part is alphanumeric and contains a number (likely enrollment), isolate it
          const isEnrollmentPattern = /^[A-Z0-9]{4,15}$/i.test(firstPart) && /[0-9]/.test(firstPart);
          if (isEnrollmentPattern) {
            enrollment = firstPart;
            fullNameStr = nameParts.slice(1).join(' ');
          } else {
            fullNameStr = nameParts.join(' ');
          }
        }
        if (!fullNameStr) {
          fullNameStr = userData?.name || '';
        }

        // Initialize form data structure based on config
        const initialData = {};
        
        let savedDraft = null;
        const userId = userData?._id || userData?.id || '';
        if (userId) {
          try {
            const draftStr = localStorage.getItem(`onboarding_draft_${userId}`);
            if (draftStr) {
              savedDraft = JSON.parse(draftStr);
            }
          } catch (e) {
            console.error("Error loading onboarding draft:", e);
          }
        }

        console.log("Onboarding Auto-fill debug:", { 
          hasUserData: !!userData,
          userDataKeys: userData ? Object.keys(userData) : [],
          enrollment, 
          fullNameStr, 
          userEmail 
        });

        enabledSections.forEach(section => {
          initialData[section.id] = {};
          section.fields.forEach(field => {
            if (field.enabled) {
               const fieldId = field.id.toLowerCase();
               const fieldLabel = field.label.toLowerCase();

               // Smart Match Logic
               const isEnrollment = fieldId.includes('enrollment') || fieldLabel.includes('enrollment');
               const isFullName = fieldId.includes('fullname') || (fieldLabel.includes('full') && fieldLabel.includes('name'));
               const isEmail = (fieldId.includes('email') || fieldLabel.includes('email') || field.type === 'email') &&
                                !fieldId.includes('personal') && !fieldLabel.includes('personal');

               const savedVal = savedDraft?.[section.id]?.[field.id];

               if (savedVal !== undefined && savedVal !== null) {
                 initialData[section.id][field.id] = savedVal;
               } else if (isEnrollment) {
                 initialData[section.id][field.id] = enrollment;
               } else if (isFullName) {
                 initialData[section.id][field.id] = fullNameStr;
               } else if (isEmail) {
                 initialData[section.id][field.id] = userEmail;
               } else {
                 initialData[section.id][field.id] = '';
               }
            }
          });
        });
        setFormData(initialData);

        if (userId) {
          const savedStep = localStorage.getItem(`onboarding_step_${userId}`);
          if (savedStep) {
            const stepNum = parseInt(savedStep);
            if (stepNum >= 1 && stepNum <= enabledSections.length) {
              setCurrentStep(stepNum);
            }
          }
        }
      }
    } catch (err) {
      setError('Failed to load form configuration.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (sectionId, fieldId, value) => {
    setFormData(prev => ({
      ...prev,
      [sectionId]: {
        ...prev[sectionId],
        [fieldId]: value
      }
    }));
  };

  const validateSection = (section, sectionData) => {
    if (!section) return null;
    
    const missingRequired = section.fields.filter(field => {
      if (!field.enabled || !field.required) return false;
      
      const fieldId = field.id.toLowerCase();
      const fieldLabel = field.label.toLowerCase();
      
      if (section.id === 'address') {
        if (fieldId.startsWith('current') || fieldLabel.includes('current')) return false;
        if (fieldId.includes('line2')) return false;
      }
      
      const value = sectionData[field.id];
      return value === undefined || value === null || String(value).trim() === '';
    });
    
    if (missingRequired.length > 0) {
      const fieldNames = missingRequired.map(f => f.label).join(', ');
      return `Please fill all required fields: ${fieldNames}`;
    }

    // Custom validation for personalEmail
    const personalEmailField = section.fields.find(f => f.id === 'personalEmail');
    if (personalEmailField && personalEmailField.enabled) {
      const pEmail = String(sectionData['personalEmail'] || '').trim().toLowerCase();
      if (pEmail) {
        if (pEmail.includes('@mitsgwl.ac.in')) {
          return 'Personal Email must not contain the institutional domain (@mitsgwl.ac.in)';
        }
        if (!pEmail.endsWith('@gmail.com')) {
          return 'Personal Email must be a valid @gmail.com address';
        }
      }
    }

    // Custom validation for phone numbers (phone, contact info fields)
    for (const field of section.fields) {
      if (field.enabled && (field.id === 'phone' || field.id.toLowerCase().includes('contact'))) {
        const val = String(sectionData[field.id] || '').trim();
        if (val) {
          const digits = val.replace(/\D/g, '');
          if (digits.length !== 10) {
            return `${field.label} must be exactly a 10-digit number`;
          }
        }
      }
    }
    
    return null;
  };

  const nextStep = () => {
    setError('');
    
    const currentSection = formConfig?.sections[currentStep - 1];
    const validationError = validateSection(currentSection, formData[currentSection?.id] || {});
    if (validationError) {
      setError(validationError);
      return;
    }
    
    setCurrentStep(prev => Math.min(prev + 1, formConfig?.sections.length || 6));
  };
  
  const prevStep = () => {
    setError('');
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    
    // Validate all sections before submission
    for (const section of formConfig?.sections || []) {
      const secError = validateSection(section, formData[section.id] || {});
      if (secError) {
        setError(secError);
        setSubmitting(false);
        return;
      }
    }
    
    try {
      const token = localStorage.getItem('token') || localStorage.getItem('temp_token');
      
      // Map dynamic formData to the schema expected by StudentProfile model
      const rawFullName = formData.personal?.fullName || '';
      const fullNameParts = rawFullName.trim().split(/\s+/);
      let firstName = '';
      let middleName = '';
      let lastName = '';
      
      if (fullNameParts.length === 1) {
        firstName = fullNameParts[0];
      } else if (fullNameParts.length === 2) {
        firstName = fullNameParts[0];
        lastName = fullNameParts[1];
      } else if (fullNameParts.length > 2) {
        firstName = fullNameParts[0];
        middleName = fullNameParts.slice(1, fullNameParts.length - 1).join(' ');
        lastName = fullNameParts[fullNameParts.length - 1];
      }

      const formatPhone = (val) => {
        let clean = String(val || '').trim().replace(/\D/g, '');
        if (clean.length > 10) {
          clean = clean.slice(-10);
        }
        return clean ? `+91 ${clean}` : '';
      };

      const mappedData = {
        fullName: {
          firstName,
          middleName,
          lastName
        },
        gender: formData.personal?.gender,
        dob: formData.personal?.dob,
        bloodGroup: formData.personal?.bloodGroup,
        nationality: formData.personal?.nationality || 'Indian',
        category: formData.personal?.category,
        religion: formData.personal?.religion,
        aadhaarNumber: formData.personal?.aadhaarNumber,
        
        familyDetails: {
          fatherName: formData.family?.fatherName,
          fatherOccupation: formData.family?.fatherOccupation,
          fatherContact: formatPhone(formData.family?.fatherContact),
          motherName: formData.family?.motherName,
          motherOccupation: formData.family?.motherOccupation,
          motherContact: formatPhone(formData.family?.motherContact),
          guardianName: formData.family?.guardianName || formData.personal?.guardianName,
          guardianContact: formatPhone(formData.family?.guardianContact || formData.personal?.guardianContact),
        },
        contactInfo: {
          mobileNumber: formatPhone(formData.personal?.phone),
          personalEmail: formData.personal?.personalEmail || formData.contact?.personalEmail,
          collegeEmail: formData.personal?.email || formData.personal?.collegeEmail || formData.identity?.email || formData.contact?.email,
          city: formData.address?.pCity || formData.contact?.permanentCity || formData.contact?.city,
          state: formData.address?.pState || formData.contact?.permanentState || formData.contact?.state,
          pinCode: formData.address?.pPincode || formData.contact?.permanentPincode || formData.contact?.pincode,
          permanentAddress: formData.address?.pAddress1 || formData.contact?.permanentAddressLine1 || formData.contact?.address,
        },
        admissionDetails: { 
          enrollmentNumber: formData.personal?.enrollmentNumber || formData.identity?.enrollmentNumber,
          courseName: formData.academic?.course,
          branch: formData.academic?.branch,
          academicYear: formData.academic?.batch,
          admissionDate: formData.academic?.admissionYear ? `${formData.academic.admissionYear}-08-01` : undefined,
          semester: formData.academic?.semester,
          session: formData.academic?.session
        },
        academicHistory: {
          tenth: {
            schoolName: formData.academic_history?.tenthSchool || formData.academic_history?.tenthSchoolName,
            board: formData.academic_history?.tenthBoard,
            percentage: formData.academic_history?.tenthPercentage || formData.academic_history?.tenthMarks
          },
          twelfth: {
            schoolName: formData.academic_history?.twelfthSchool || formData.academic_history?.twelfthSchoolName,
            board: formData.academic_history?.twelfthBoard,
            percentage: formData.academic_history?.twelfthPercentage || formData.academic_history?.twelfthMarks
          },
          diploma: {
            schoolName: formData.academic_history?.diplomaSchool,
            percentage: formData.academic_history?.diplomaPercentage
          }
        },
        documents: { ...formData.uploads },
        bankDetails: {
          accountHolderName: formData.bank?.accountHolderName,
          bankName: formData.bank?.bankName,
          accountNumber: formData.bank?.accountNumber,
          ifscCode: formData.bank?.ifscCode,
          branch: formData.bank?.branch
        }
      };

      const response = await axios.post('http://localhost:3031/api/student/submit-profile', mappedData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setSuccess(true);
        // Clear draft and step from localStorage
        try {
          const userData = JSON.parse(localStorage.getItem('user') || localStorage.getItem('temp_user'));
          const userId = userData?._id || userData?.id || '';
          if (userId) {
            localStorage.removeItem(`onboarding_draft_${userId}`);
            localStorage.removeItem(`onboarding_step_${userId}`);
          }
        } catch (e) {
          console.error("Error clearing onboarding draft:", e);
        }
        
        // Update localStorage with fresh token and completed user profile
        if (response.data.token) {
          localStorage.setItem('token', response.data.token);
        } else {
          const tempToken = localStorage.getItem('temp_token');
          if (tempToken) {
            localStorage.setItem('token', tempToken);
          }
        }

        if (response.data.user) {
          localStorage.setItem('user', JSON.stringify(response.data.user));
        } else {
          const tempUser = localStorage.getItem('temp_user');
          if (tempUser) {
            const parsed = JSON.parse(tempUser);
            parsed.isProfileComplete = true;
            localStorage.setItem('user', JSON.stringify(parsed));
          }
        }

        // Clean up temporary keys
        localStorage.removeItem('temp_user');
        localStorage.removeItem('temp_token');
        
        // Signal auth change to components like Header
        window.dispatchEvent(new Event("auth-change"));
        
        setTimeout(() => {
          navigate('/');
        }, 2000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit profile. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const currentSection = formConfig?.sections[currentStep - 1];
  const Icon = IconMap[currentSection?.icon] || List;



  const renderField = (field, sectionId) => {
    if (!field.enabled || field.id === 'section') return null;

    const sectionData = formData[sectionId] || {};
    const fieldValue = sectionData[field.id] !== undefined ? sectionData[field.id] : '';

    const fieldId = field.id.toLowerCase();
    const fieldLabel = field.label.toLowerCase();



    // Filter address fields (Only show one set of address fields)
    if (fieldId.startsWith('current') || fieldLabel.includes('current')) return null;
    if (fieldId.startsWith('permanent') || fieldLabel.includes('permanent')) {
       if (fieldId.includes('line2')) return null; // Hide line 2 for simplicity
    }

    // Standardize State/Country dropdowns
    if (fieldId.includes('state')) {
      const states = [
        "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", 
        "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", 
        "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", 
        "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", 
        "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh", 
        "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", 
        "Ladakh", "Lakshadweep", "Puducherry", "Others"
      ];
      return (
        <Select 
          key={field.id}
          label="State"
          options={states}
          value={fieldValue}
          onChange={(e) => handleInputChange(sectionId, field.id, e.target.value)}
          required={field.required}
        />
      );
    }
    if (fieldId.includes('country')) {
      return (
        <Select 
          key={field.id}
          label="Country"
          options={["India", "Others"]}
          value={fieldValue}
          onChange={(e) => handleInputChange(sectionId, field.id, e.target.value)}
          required={field.required}
        />
      );
    }

    // Standard labels for remaining address fields
    if (fieldId.startsWith('permanent')) {
      if (fieldId.includes('city')) field.label = "City";
      if (fieldId.includes('district')) field.label = "District";
      if (fieldId.includes('pincode')) field.label = "Pincode";
      if (fieldId.includes('line1')) field.label = "Address (House No, Street, Area)";
    }

    // Smart Dropdowns for Occupation
    if (field.id.toLowerCase().includes('occupation')) {
      const occupationOptions = [
        "Private Service",
        "Government Service",
        "Business",
        "Self-Employed",
        "Home Maker",
        "Retired",
        "Farmer",
        "Others"
      ];
      return (
        <Select 
          key={field.id}
          label={field.label}
          options={occupationOptions}
          value={fieldValue}
          onChange={(e) => handleInputChange(sectionId, field.id, e.target.value)}
          required={field.required}
        />
      );
    }

    // Filter fields for contact section
    if (sectionId === 'contact') {
      
      // Only allow Personal Email and Phone Numbers
      const isPersonal = fieldId.includes('personal') || fieldLabel.includes('personal');
      const isPhone = fieldId.includes('phone') || fieldLabel.includes('phone') || fieldId.includes('contact') || fieldLabel.includes('contact');
      
      // Specifically block anything that looks like Institutional/Student/College Email OR Alternate Phone
      const isInstitutionalEmail = fieldLabel.includes('student email') || fieldLabel.includes('college email') || fieldLabel.includes('institute email');
      const isAlternate = fieldId.includes('alternate') || fieldLabel.includes('alternate');
      
      if (isInstitutionalEmail || isAlternate || (!isPersonal && !isPhone)) return null;

      // Force both to be required
      field.required = true;
    }

    // Smart Dropdowns for Academic Section
    if (sectionId === 'academic') {
      const courseMap = {
        "Bachelor of Technology": "B.Tech",
        "Master of Technology": "M.Tech",
        "Master of Business Administration": "MBA",
        "Master of Computer Applications": "MCA",
        "Bachelor of Architecture": "B.Arch",
        "Master of Urban Planning": "MUP"
      };

      const selectedCourse = formData[sectionId]?.course;
      const selectedProg = courseMap[selectedCourse];

      if (field.id === 'course') {
        return (
          <Select 
            key={field.id}
            label={field.label}
            options={Object.keys(courseMap)}
            value={fieldValue}
            onChange={(e) => {
              const course = e.target.value;
              setFormData(prev => ({
                ...prev,
                [sectionId]: {
                  ...prev[sectionId],
                  course: course,
                  department: '',
                  branch: '',
                  semester: '',
                  batch: ''
                }
              }));
            }}
            required={field.required}
          />
        );
      }

      if (field.id === 'department') {
        // Filter departments that offer the selected program type
        const filteredDepts = departments.filter(dept => {
          if (!selectedProg) return true;
          const deptBranches = getBranchesForDept(dept);
          return deptBranches.some(b => b.program.startsWith(selectedProg));
        });

        return (
          <Select 
            key={field.id}
            label={field.label}
            options={filteredDepts}
            value={fieldValue}
            onChange={(e) => {
              const dept = e.target.value;
              setFormData(prev => ({
                ...prev,
                [sectionId]: {
                  ...prev[sectionId],
                  department: dept,
                  branch: '',
                  semester: '',
                  batch: ''
                }
              }));
            }}
            disabled={!selectedCourse}
            required={field.required}
          />
        );
      }

      if (field.id === 'branch') {
        const dept = formData[sectionId]?.department;
        const filteredBranches = dept ? getBranchesForDept(dept).filter(b => {
          if (!selectedProg) return true;
          return b.program.startsWith(selectedProg);
        }) : [];

        return (
          <Select 
            key={field.id}
            label={field.label}
            options={filteredBranches.map(b => b.name)}
            value={fieldValue}
            onChange={(e) => {
              const branchName = e.target.value;
              const branchInfo = filteredBranches.find(b => b.name === branchName);
              
              const currentYear = new Date().getFullYear();
              const durationYears = parseInt(branchInfo?.duration) || 4;
              const defaultBatch = `${currentYear}-${currentYear + durationYears}`;

              setFormData(prev => ({
                ...prev,
                [sectionId]: {
                  ...prev[sectionId],
                  branch: branchName,
                  batch: defaultBatch,
                  admissionYear: currentYear.toString(),
                  expectedGraduation: (currentYear + durationYears).toString()
                }
              }));
            }}
            disabled={!dept}
            required={field.required}
          />
        );
      }

      if (field.id === 'semester') {
        const branchName = formData[sectionId]?.branch;
        const branchInfo = getBranchInfo(branchName);
        const maxSems = branchInfo?.semesters || 8;
        const semOptions = Array.from({ length: maxSems }, (_, i) => (i + 1).toString());
        return (
          <Select 
            key={field.id}
            label={field.label}
            options={semOptions}
            value={fieldValue}
            onChange={(e) => handleInputChange(sectionId, field.id, e.target.value)}
            required={field.required}
          />
        );
      }

      const currentYear = new Date().getFullYear();
      const academicDropdowns = {
        'batch': [
          `${currentYear-4}-${currentYear}`, 
          `${currentYear-3}-${currentYear+1}`, 
          `${currentYear-2}-${currentYear+2}`, 
          `${currentYear-1}-${currentYear+3}`, 
          `${currentYear}-${currentYear+4}`,
          `${currentYear}-${currentYear+2}`,
          `${currentYear}-${currentYear+5}`
        ],
        'academicYear': [
          `${currentYear-1}-${currentYear % 100}`, 
          `${currentYear}-${(currentYear + 1) % 100}`, 
          `${currentYear+1}-${(currentYear + 2) % 100}`
        ],
        'session': ['July-Dec', 'Jan-June'],
        'admissionYear': Array.from({ length: 5 }, (_, i) => (currentYear - i).toString()),
        'expectedGraduation': Array.from({ length: 6 }, (_, i) => (currentYear + i).toString())
      };

      if (academicDropdowns[field.id]) {
        return (
          <Select 
            key={field.id}
            label={field.label}
            options={academicDropdowns[field.id]}
            value={fieldValue}
            onChange={(e) => handleInputChange(sectionId, field.id, e.target.value)}
            required={field.required}
          />
        );
      }
    }

    // Default renderings...
    if (field.type === 'select') {
        return (
            <Select 
                key={field.id}
                label={field.label}
                options={field.options || []}
                value={fieldValue}
                onChange={(e) => handleInputChange(sectionId, field.id, e.target.value)}
                required={field.required}
            />
        );
    }

    if (field.type === 'file') {
        return (
          <FileUpload 
            key={field.id} 
            label={field.label} 
            required={field.required} 
            onChange={(val) => handleInputChange(sectionId, field.id, val)}
            value={fieldValue}
          />
        );
    }
    
    // Auto-calculate max date for age >= 16
    let maxDate = undefined;
    if (field.type === 'date' && (fieldId.includes('dob') || fieldLabel.includes('birth'))) {
      const today = new Date();
      const sixteenYearsAgo = new Date(today.getFullYear() - 16, today.getMonth(), today.getDate());
      maxDate = sixteenYearsAgo.toISOString().split('T')[0];
    }

    const isLocked = ((fieldId.includes('enrollment') || fieldLabel.includes('enrollment') ||
                       fieldId.includes('email') || fieldLabel.includes('email') || field.type === 'email') &&
                      !fieldId.includes('personal') && !fieldLabel.includes('personal')) &&
                     fieldId !== 'fullname';

    let placeholderText = "";
    if (isLocked) {
      placeholderText = "Auto-filled from Google Account";
    } else {
      const labelLower = field.label.toLowerCase();
      if (labelLower.includes('phone') || labelLower.includes('contact') || labelLower.includes('mobile')) {
        placeholderText = "e.g., 9876543210";
      } else if (labelLower.includes('pincode') || labelLower.includes('pin code')) {
        placeholderText = "e.g., 474005";
      } else if (labelLower.includes('date') || labelLower.includes('dob')) {
        placeholderText = "Select date";
      } else if (labelLower.includes('email')) {
        placeholderText = "e.g., name@domain.com";
      } else {
        placeholderText = `Enter ${labelLower}`;
      }
    }

    const isPhoneField = field.id === 'phone' || field.id.toLowerCase().includes('contact');

    return (
        <Input 
            key={field.id}
            label={field.label}
            type={field.type}
            value={fieldValue}
            onChange={(e) => handleInputChange(sectionId, field.id, e.target.value)}
            required={field.required}
            readOnly={isLocked}
            disabled={isLocked}
            max={maxDate}
            placeholder={placeholderText}
            prefix={isPhoneField ? "+91" : undefined}
        />
    );
  };

  return (
    <div className="lg:h-[calc(100vh-80px)] min-h-[calc(100vh-80px)] bg-[#f8fafc] flex flex-col lg:flex-row overflow-hidden">
      {/* Mobile Stepper (visible on mobile only) */}
      <div className="lg:hidden flex flex-col gap-2 p-4 bg-white border-b border-slate-200 shrink-0">
        <div className="flex justify-between items-center">
          <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">
            Step {currentStep} of {formConfig?.sections.length || 6}
          </span>
          <span className="text-xs font-bold text-slate-900">
            {currentSection?.title}
          </span>
        </div>
        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div 
            className="h-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${(currentStep / (formConfig?.sections.length || 6)) * 100}%` }}
          />
        </div>
      </div>

      {/* Desktop Vertical Sidebar Stepper */}
      <div className="hidden lg:flex flex-col justify-between w-80 bg-white border-r border-slate-200 p-8 h-full shrink-0 animate-fade-in">
        <div className="space-y-8">
          <div>
            <h2 className="text-xl font-black tracking-tight text-gray-900 uppercase">
              Student <span className="text-indigo-600">Onboarding</span>
            </h2>
            <p className="text-xs text-gray-400 font-semibold mt-1">
              Complete your institutional identity setup.
            </p>
          </div>
          
          <div className="flex flex-col gap-6">
            {formConfig?.sections.map((section, idx) => {
              const StepIcon = IconMap[section.icon] || List;
              const stepNum = idx + 1;
              const isCompleted = currentStep > stepNum;
              const isActive = currentStep === stepNum;
              
              return (
                <div key={section.id} className="flex items-center gap-4 group">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all shrink-0 ${
                    isActive ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100 ring-4 ring-indigo-50' : 
                    isCompleted ? 'bg-emerald-500 border-emerald-500 text-white shadow-md' : 'bg-white border-slate-200 text-slate-400'
                  }`}>
                    {isCompleted ? <CheckCircle2 size={18} /> : <StepIcon size={18} />}
                  </div>
                  <div className="min-w-0">
                    <span className={`block text-[9px] font-black tracking-widest uppercase ${isActive ? 'text-indigo-600' : 'text-slate-400'}`}>
                      Step {stepNum}
                    </span>
                    <h4 className={`text-xs font-bold leading-tight truncate ${isActive ? 'text-slate-900' : 'text-slate-500'}`}>
                      {section.title}
                    </h4>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        
        <div className="text-[10px] text-slate-400 font-semibold border-t border-slate-50 pt-4 leading-relaxed">
          Madhav Institute of Technology and Science, Gwalior
        </div>
      </div>

      {/* Right Column: Dynamic Form Container */}
      <div className="flex-1 flex flex-col h-full bg-[#f8fafc] overflow-hidden">
        
        {/* Step Header */}
        {!success && (
          <div className="px-6 lg:px-12 py-5 bg-white border-b border-slate-200 shrink-0 flex items-center gap-3 shadow-sm">
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
              <Icon size={22} />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900 tracking-tight uppercase leading-none">
                {currentSection?.title}
              </h3>
              <p className="text-xs text-slate-400 font-bold mt-1">
                Please provide accurate details for section {currentStep} of {formConfig?.sections.length || 6}.
              </p>
            </div>
          </div>
        )}

        {/* Scrollable Form Fields Box */}
        <div className="flex-1 overflow-y-auto px-4 lg:px-8 py-6 flex justify-center items-start">
          <div className="w-full max-w-5xl">
              <AnimatePresence mode="wait">
                {success ? (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }} 
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center justify-center py-16 text-center"
                  >
                    <div className="w-24 h-24 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-8 shadow-inner shadow-emerald-100/50">
                      <CheckCircle2 size={48} strokeWidth={1.5} />
                    </div>
                    <h2 className="text-4xl font-black text-slate-900 mb-3 tracking-tight">Submission Successful!</h2>
                    <p className="text-slate-500 font-medium max-w-sm">Your profile has been synchronized with the campus database. Redirecting to your dashboard...</p>
                  </motion.div>
                ) : (
                  <div key={currentStep}>
                    <motion.div 
                      initial={{ opacity: 0, y: 15 }} 
                      animate={{ opacity: 1, y: 0 }} 
                      exit={{ opacity: 0, y: -15 }}
                      transition={{ duration: 0.3, ease: "easeOut" }}
                      className="w-full bg-white rounded-3xl border border-slate-200/80 shadow-2xl shadow-indigo-100/20 p-8 md:p-10 space-y-8"
                    >
                      {currentSection?.id === 'personal' ? (
                        <div className="space-y-10 animate-fade-in">
                          {/* Personal Info Grid */}
                          <div className="space-y-6">
                            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                                <User size={18} />
                              </div>
                              <h3 className="text-sm font-black uppercase tracking-wider text-slate-700">Personal Details</h3>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-5">
                              {currentSection.fields.map(field => renderField(field, currentSection.id))}
                            </div>
                          </div>
                        </div>
                      ) : currentSection?.id === 'family' ? (
                        <div className="space-y-10 animate-fade-in">
                          {/* Father's Information */}
                          <div className="space-y-6">
                            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                                <User size={18} />
                              </div>
                              <h3 className="text-sm font-black uppercase tracking-wider text-slate-700">Father's Information</h3>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-5">
                              {currentSection.fields
                                .filter(f => f.id.toLowerCase().includes('father'))
                                .map(field => renderField(field, currentSection.id))}
                            </div>
                          </div>

                          {/* Mother's Information */}
                          <div className="space-y-6">
                            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                              <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
                                <Users size={18} />
                              </div>
                              <h3 className="text-sm font-black uppercase tracking-wider text-slate-700">Mother's Information</h3>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-5">
                              {currentSection.fields
                                .filter(f => f.id.toLowerCase().includes('mother'))
                                .map(field => renderField(field, currentSection.id))}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-5 animate-fade-in">
                          {currentSection?.fields.map(field => renderField(field, currentSection.id))}
                        </div>
                      )}
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
          </div>
        </div>

        {/* Footer Actions */}
        {!success && (
          <div className="px-6 lg:px-12 py-5 bg-white border-t border-slate-200 shrink-0">
            <div className="flex items-center justify-between">
              <button
                onClick={prevStep}
                disabled={currentStep === 1 || submitting}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${
                  currentStep === 1 
                    ? 'opacity-0 pointer-events-none' 
                    : 'text-slate-400 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <ChevronLeft size={18} /> Previous
              </button>
              
              <div className="flex items-center gap-4">
                {currentStep === formConfig?.sections.length ? (
                  <button
                    onClick={handleSubmit}
                    disabled={submitting}
                    className="flex items-center gap-3 px-6 py-2.5 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 disabled:opacity-50 active:scale-95"
                  >
                    {submitting ? (
                      <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Finalizing...</>
                    ) : (
                      <>Submit Profile <CheckCircle2 size={18} /></>
                    )}
                  </button>
                ) : (
                  <button
                    onClick={nextStep}
                    className="flex items-center gap-3 px-6 py-2.5 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 active:scale-95"
                  >
                    Continue <ChevronRight size={18} />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      {/* Floating Toast Notification for validation / submission errors */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 right-6 px-5 py-3.5 bg-white border border-rose-100 rounded-2xl flex items-center gap-3 shadow-2xl shadow-indigo-100/30 z-[100] max-w-sm text-rose-600 border-2"
          >
            <AlertCircle size={18} className="shrink-0 text-rose-500" />
            <div className="flex-1 min-w-0 pr-2">
              <span className="text-xs font-bold leading-tight">{error}</span>
            </div>
            <button 
              type="button"
              onClick={() => setError('')} 
              className="p-1 text-slate-400 hover:text-slate-600 transition-colors shrink-0"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Input({ label, type = 'text', value, onChange, required, readOnly, disabled, placeholder, max, prefix }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-bold text-slate-600 ml-1 flex items-center gap-1">
        {label} {required && <span className="text-rose-500 font-bold">*</span>}
      </label>
      <div className="relative flex items-center">
        {prefix && (
          <span className="absolute left-3 text-xs font-bold text-slate-400 select-none">
            {prefix}
          </span>
        )}
        <input
          type={type}
          value={value}
          onChange={onChange}
          readOnly={readOnly}
          disabled={disabled}
          placeholder={placeholder}
          max={max}
          className={`w-full py-2 rounded-xl border transition-all duration-200 outline-none text-xs placeholder:text-slate-400/60 
            ${prefix ? 'pl-11 pr-3' : 'px-3'}
            ${disabled || readOnly 
              ? 'bg-slate-50 border-slate-200/85 text-slate-500 font-medium cursor-not-allowed opacity-90 shadow-inner' 
              : 'bg-slate-50/50 border-slate-200/85 focus:bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100/40 hover:bg-slate-50 hover:border-slate-300 text-slate-800 font-semibold'
            }`}
        />
      </div>
    </div>
  );
}

function Select({ label, options, value, onChange, required, disabled }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-bold text-slate-600 ml-1 flex items-center gap-1">
        {label} {required && <span className="text-rose-500 font-bold">*</span>}
      </label>
      <select
        value={value}
        onChange={onChange}
        disabled={disabled}
        className={`px-3 py-2 rounded-xl border transition-all duration-200 outline-none text-slate-800 font-semibold text-xs appearance-none cursor-pointer
          ${disabled 
            ? 'bg-slate-50 border-slate-200/85 text-slate-500 cursor-not-allowed opacity-90 shadow-inner' 
            : 'bg-slate-50/50 border-slate-200/85 focus:bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100/40 hover:bg-slate-50 hover:border-slate-300'
          }`}
        style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' fill=\'none\' viewBox=\'0 0 24 24\' stroke=\'%2364748b\'%3E%3Cpath stroke-linecap=\'round\' stroke-linejoin=\'round\' stroke-width=\'2\' d=\'19 9l-7 7-7-7\' /%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.75rem center', backgroundSize: '0.75rem' }}
      >
        <option value="">Select {label}</option>
        {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
      </select>
    </div>
  );
}

function FileUpload({ label, required, onChange, value }) {
  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      onChange(e.target.files[0].name);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-bold text-slate-600 ml-1 flex items-center gap-1">
        {label} {required && <span className="text-rose-500 font-bold">*</span>}
      </label>
      <div className="relative group">
        <input 
          type="file" 
          onChange={handleFileChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
        />
        <div className="px-3 py-4 border-2 border-dashed border-slate-200/80 rounded-xl group-hover:border-indigo-400 group-hover:bg-indigo-50/20 transition-all duration-300 flex flex-col items-center gap-2 bg-slate-50/30">
          <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center border border-slate-200 shadow-sm group-hover:shadow-md group-hover:scale-105 transition-all duration-300">
            <Upload className="text-slate-400 group-hover:text-indigo-600" size={16} />
          </div>
          <div className="text-center">
            <span className="block text-xs font-black text-slate-600 group-hover:text-indigo-600 transition-colors">
              {value ? `Selected: ${value}` : `Upload ${label}`}
            </span>
            <span className="block text-[9px] text-slate-400 font-bold mt-0.5">PNG, JPG or PDF up to 5MB</span>
          </div>
        </div>
      </div>
    </div>
  );
}
