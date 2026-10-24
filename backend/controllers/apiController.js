import crypto from 'crypto';
import Application from '../models/Application.js';
import StudentProfile, { mapToLegacyProfile } from '../models/StudentProfile.js';
import StudentAddress from '../models/student/Address.js';
import StudentAcademic from '../models/student/Academic.js';

export const lookupStudent = async (req, res) => {
  try {
    const clientId = req.headers['x-api-key'];
    const signature = req.headers['x-signature'];
    const { email, enrollment } = req.query;

    if (!clientId || !signature) {
      return res.status(401).json({ success: false, message: 'Missing x-api-key or x-signature headers.' });
    }

    // Find Application
    const app = await Application.findOne({ clientId, status: 'approved' });
    if (!app) {
      return res.status(403).json({ success: false, message: 'Invalid or unapproved application.' });
    }

    // Verify HMAC Signature
    // Payload for GET is the query parameters sorted alphabetically
    const params = new URLSearchParams(req.query);
    params.sort();
    const payload = params.toString();
    
    const expectedSignature = crypto
      .createHmac('sha256', app.clientSecret)
      .update(payload)
      .digest('hex');

    if (signature !== expectedSignature) {
      return res.status(401).json({ success: false, message: 'Invalid HMAC signature.' });
    }

    if (!email && !enrollment) {
      return res.status(400).json({ success: false, message: 'Provide either email or enrollment.' });
    }

    // Search for student using normalized sub-models
    let studentProfile = null;
    if (email) {
      const address = await StudentAddress.findOne({
        $or: [
          { 'contactInfo.collegeEmail': email },
          { 'contactInfo.personalEmail': email }
        ]
      });
      if (address) {
        studentProfile = await StudentProfile.findOne({ userId: address.userId })
          .populate('personal')
          .populate('address')
          .populate('bank')
          .populate('academic')
          .populate('documents');
      }
    } else {
      const academic = await StudentAcademic.findOne({
        'admissionDetails.enrollmentNumber': enrollment
      });
      if (academic) {
        studentProfile = await StudentProfile.findOne({ userId: academic.userId })
          .populate('personal')
          .populate('address')
          .populate('bank')
          .populate('academic')
          .populate('documents');
      }
    }

    if (!studentProfile) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const legacyStudent = mapToLegacyProfile(studentProfile);

    // Filter data based on approved scopes
    const filteredData = {};
    app.requestedFields.forEach(scope => {
      const parts = scope.split('.');
      if (parts.length === 2) {
        const [section, field] = parts;
        if (legacyStudent[section] && legacyStudent[section][field] !== undefined) {
          if (!filteredData[section]) filteredData[section] = {};
          filteredData[section][field] = legacyStudent[section][field];
        }
      } else {
        const field = parts[0];
        if (legacyStudent[field] !== undefined) {
          filteredData[field] = legacyStudent[field];
        }
      }
    });

    res.status(200).json({
      success: true,
      data: filteredData
    });

  } catch (error) {
    console.error('API Lookup Error:', error);
    res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};
