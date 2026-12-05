import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import StudentPersonal from '../models/student/Personal.js';
import StudentAddress from '../models/student/Address.js';
import StudentBank from '../models/student/Bank.js';
import StudentAcademic from '../models/student/Academic.js';
import StudentDocuments from '../models/student/Documents.js';
import SystemSettings from '../models/SystemSettings.js';
import WifiAccount from '../models/WifiAccount.js';
import { provisionStudentWifiCredentials } from '../services/radiusProvisioner.js';
import { recordAuthLog } from '../utils/auditLogger.js';

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const PASSKEY_PREFIX = 'ca_pk_';
const PASSKEY_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const getPasskeyPepper = () => {
  return process.env.PASSKEY_SECRET || process.env.JWT_SECRET || 'campusauth-default-passkey-pepper';
};

/**
 * Hashes a raw authorized passkey using HMAC-SHA256 so raw keys are never stored at rest.
 */
export const hashPasskey = (rawPasskey) => {
  return crypto
    .createHmac('sha256', getPasskeyPepper())
    .update(String(rawPasskey))
    .digest('hex');
};

/**
 * Generates a 256-bit cryptographically random authorized passkey.
 */
export const generateAuthorizedPasskey = () => {
  const randomPart = crypto.randomBytes(32).toString('base64url');
  const rawPasskey = `${PASSKEY_PREFIX}${randomPart}`;
  const passkeyHash = hashPasskey(rawPasskey);
  const passkeyPrefix = `${rawPasskey.slice(0, 10)}...${rawPasskey.slice(-4)}`;
  const passkeyIssuedAt = new Date();
  const passkeyExpiresAt = new Date(Date.now() + PASSKEY_TTL_MS);

  return {
    rawPasskey,
    passkeyHash,
    passkeyPrefix,
    passkeyIssuedAt,
    passkeyExpiresAt,
  };
};

/**
 * Splits a two-part institute Google display name like "BTIT24O1058 Harsh Manmode"
 * into enrollment number and full name components.
 */
export const parseInstituteIdentity = (rawName = '', email = '') => {
  const trimmedName = String(rawName || '').trim();
  const parts = trimmedName ? trimmedName.split(/\s+/) : [];

  let enrollmentNumber = '';
  let fullName = trimmedName;

  if (parts.length >= 2) {
    const firstPart = parts[0];
    const isEnrollmentPattern = /^[A-Z0-9_-]{4,20}$/i.test(firstPart) && /\d/.test(firstPart);
    if (isEnrollmentPattern) {
      enrollmentNumber = firstPart.toUpperCase();
      fullName = parts.slice(1).join(' ');
    }
  }

  if (!enrollmentNumber && email && email.toLowerCase().endsWith('@mitsgwl.ac.in')) {
    const emailPrefix = email.split('@')[0].trim();
    if (/^[A-Z0-9_-]{4,20}$/i.test(emailPrefix) && /\d/.test(emailPrefix)) {
      enrollmentNumber = emailPrefix.toUpperCase();
    }
  }

  if (!fullName) {
    fullName = trimmedName || (email ? email.split('@')[0] : 'Student');
  }

  const nameTokens = fullName.split(/\s+/).filter(Boolean);
  let firstName = '';
  let middleName = '';
  let lastName = '';

  if (nameTokens.length === 1) {
    firstName = nameTokens[0];
  } else if (nameTokens.length === 2) {
    firstName = nameTokens[0];
    lastName = nameTokens[1];
  } else if (nameTokens.length > 2) {
    firstName = nameTokens[0];
    middleName = nameTokens.slice(1, -1).join(' ');
    lastName = nameTokens[nameTokens.length - 1];
  }

  return {
    enrollmentNumber,
    fullName,
    nameParts: { firstName, middleName, lastName },
  };
};

/**
 * Creates or updates the student profile records with identity fields
 * fetched automatically from the Google login payload.
 */
const syncStudentProfileFromAuth = async (user, { enrollmentNumber, nameParts }, picture) => {
  const userId = user._id;

  const personalDoc = await StudentPersonal.findOneAndUpdate(
    { userId },
    {
      $set: {
        userId,
        fullName: nameParts,
        ...(picture ? { photoUrl: picture } : {}),
      },
    },
    { upsert: true, new: true }
  );

  const addressDoc = await StudentAddress.findOneAndUpdate(
    { userId },
    {
      $set: {
        userId,
        'contactInfo.collegeEmail': user.email,
      },
    },
    { upsert: true, new: true }
  );

  const academicUpdate = enrollmentNumber
    ? { $set: { userId, 'admissionDetails.enrollmentNumber': enrollmentNumber } }
    : { $setOnInsert: { userId } };

  const academicDoc = await StudentAcademic.findOneAndUpdate(
    { userId },
    academicUpdate,
    { upsert: true, new: true }
  );

  const bankDoc = await StudentBank.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId, bankDetails: {} } },
    { upsert: true, new: true }
  );

  const documentsDoc = await StudentDocuments.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId, documents: {} } },
    { upsert: true, new: true }
  );

  await StudentProfile.findOneAndUpdate(
    { userId },
    {
      $set: {
        userId,
        personal: personalDoc._id,
        address: addressDoc._id,
        bank: bankDoc._id,
        academic: academicDoc._id,
        documents: documentsDoc._id,
      },
    },
    { upsert: true, new: true }
  );
};

export const googleAuth = async (req, res) => {
  const { credential } = req.body;
  try {
    // Verify the credential token from Google
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const { sub, email, name, picture, email_verified: emailVerified } = payload;

    if (emailVerified === false) {
      return res.status(403).json({
        success: false,
        message: 'Unverified Google email account rejected.',
      });
    }

    const settings = await SystemSettings.getSettings().catch(() => null);
    const enforceDomain = process.env.REQUIRE_INSTITUTE_DOMAIN === 'true' || Boolean(settings?.requireInstituteDomain);

    // Check for allowed domains or specific admin email
    let role = '';

    // Explicit Admin Check from ENV (supports comma-separated list)
    const adminEmails = process.env.ADMIN_EMAIL
      ? process.env.ADMIN_EMAIL.split(',').map(e => e.trim().toLowerCase())
      : [];

    const emailLower = String(email || '').toLowerCase();
    const allowedDomains = (settings?.allowedStudentDomains?.length ? settings.allowedStudentDomains : ['mitsgwl.ac.in'])
      .map(d => d.toLowerCase());

    if (adminEmails.includes(emailLower)) {
      role = 'admin';
    } else if (allowedDomains.some(domain => emailLower.endsWith(`@${domain}`))) {
      role = 'student';
    } else if (emailLower.endsWith('@mitsgwalior.in')) {
      role = 'admin';
    } else if (enforceDomain) {
      await recordAuthLog({
        email: emailLower,
        eventType: 'google_login',
        success: false,
        reason: 'Rejected non-institute email domain',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      return res.status(403).json({
        success: false,
        message: 'Access denied. Please use your official MITS institute email ID (@mitsgwl.ac.in).',
      });
    } else {
      // Preserve testing flexibility when domain enforcement is off
      role = 'student';
    }

    const parsedIdentity = parseInstituteIdentity(name, email);
    const resolvedName = role === 'student' ? parsedIdentity.fullName : (name || parsedIdentity.fullName);
    const resolvedEnrollment = role === 'student' ? parsedIdentity.enrollmentNumber : '';

    const {
      rawPasskey,
      passkeyHash,
      passkeyPrefix,
      passkeyIssuedAt,
      passkeyExpiresAt,
    } = generateAuthorizedPasskey();

    // Check if user already exists
    let user = await User.findOne({ $or: [{ googleId: sub }, { email }] });

    if (!user) {
      // Create new user; students are auto-provisioned from institute Google info without extra onboarding
      user = await User.create({
        googleId: sub,
        email,
        name: resolvedName,
        enrollmentNumber: resolvedEnrollment,
        picture,
        role,
        isProfileComplete: true,
        isEmailVerified: true,
        passkeyHash,
        passkeyPrefix,
        passkeyIssuedAt,
        passkeyExpiresAt,
      });
    } else {
      // Always synchronize role, fetched Google profile info, and issue a fresh authorized passkey
      user.googleId = sub;
      user.email = email;
      user.role = role;
      user.name = resolvedName;
      user.picture = picture;
      user.isEmailVerified = true;
      if (resolvedEnrollment) {
        user.enrollmentNumber = resolvedEnrollment;
      }
      if (role === 'student') {
        user.isProfileComplete = true;
      }
      user.passkeyHash = passkeyHash;
      user.passkeyPrefix = passkeyPrefix;
      user.passkeyIssuedAt = passkeyIssuedAt;
      user.passkeyExpiresAt = passkeyExpiresAt;
      await user.save();
    }

    let wifiCredentials = null;
    if (role === 'student') {
      await syncStudentProfileFromAuth(user, parsedIdentity, picture);
      if (process.env.AUTO_PROVISION_WIFI_ON_LOGIN !== 'false') {
        try {
          const provisioned = await provisionStudentWifiCredentials(user, {
            resetIfExists: false,
            actorId: user._id,
          });
          wifiCredentials = {
            studentId: provisioned.account.studentId,
            wifiUsername: provisioned.account.wifiUsername,
            ...(provisioned.plainPassword ? { wifiPassword: provisioned.plainPassword } : {}),
            wifiStatus: provisioned.account.wifiStatus,
            maxDevices: provisioned.account.maxDevices,
            expiresAt: provisioned.account.expiresAt,
            radiusSyncStatus: provisioned.account.radiusSyncStatus,
            isNew: !provisioned.alreadyExists,
          };
        } catch (wifiErr) {
          console.error('Wi-Fi auto-provisioning error on login:', wifiErr.message);
        }
      }
    }

    await recordAuthLog({
      userId: user._id,
      wifiUsername: wifiCredentials?.wifiUsername || user.enrollmentNumber || '',
      email: user.email,
      eventType: 'google_login',
      success: true,
      reason: 'Google OAuth login succeeded',
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    const isRestricted = false;

    const token = jwt.sign(
      {
        userId: user._id,
        role: user.role,
        isProfileComplete: user.isProfileComplete,
        restricted: isRestricted,
      },
      process.env.JWT_SECRET || 'secretkey',
      { expiresIn: '7d' }
    );

    res.status(200).json({
      success: true,
      result: user,
      token,
      passkey: rawPasskey,
      wifiCredentials,
      onboardingRequired: false,
    });
  } catch (error) {
    console.error('Error verifying Google Token:', error);
    res.status(401).json({ success: false, message: 'Invalid Authentication' });
  }
};

export const regeneratePasskey = async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      rawPasskey,
      passkeyHash,
      passkeyPrefix,
      passkeyIssuedAt,
      passkeyExpiresAt,
    } = generateAuthorizedPasskey();

    const user = await User.findByIdAndUpdate(
      userId,
      {
        $set: {
          passkeyHash,
          passkeyPrefix,
          passkeyIssuedAt,
          passkeyExpiresAt,
        },
      },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.status(200).json({
      success: true,
      passkey: rawPasskey,
      result: user,
    });
  } catch (error) {
    console.error('Error regenerating passkey:', error);
    res.status(500).json({ success: false, message: 'Failed to regenerate passkey.' });
  }
};

export const verifyPasskey = async (req, res) => {
  try {
    const rawPasskey = req.body?.passkey || req.headers['x-passkey'];
    if (typeof rawPasskey !== 'string' || !rawPasskey.startsWith(PASSKEY_PREFIX) || rawPasskey.length < 48) {
      return res.status(401).json({ success: false, authorized: false, message: 'Invalid passkey format.' });
    }

    const candidateHash = hashPasskey(rawPasskey);
    const user = await User.findOne({ passkeyHash: candidateHash }).select('+passkeyHash');

    if (!user || !user.passkeyHash) {
      return res.status(401).json({ success: false, authorized: false, message: 'Unauthorized passkey.' });
    }

    const storedBuf = Buffer.from(user.passkeyHash, 'hex');
    const candidateBuf = Buffer.from(candidateHash, 'hex');
    if (storedBuf.length !== candidateBuf.length || !crypto.timingSafeEqual(storedBuf, candidateBuf)) {
      return res.status(401).json({ success: false, authorized: false, message: 'Unauthorized passkey.' });
    }

    if (user.passkeyExpiresAt && user.passkeyExpiresAt < new Date()) {
      return res.status(401).json({ success: false, authorized: false, message: 'Passkey has expired.' });
    }

    res.status(200).json({
      success: true,
      authorized: true,
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        enrollmentNumber: user.enrollmentNumber,
        picture: user.picture,
        role: user.role,
        passkeyIssuedAt: user.passkeyIssuedAt,
        passkeyExpiresAt: user.passkeyExpiresAt,
      },
    });
  } catch (error) {
    console.error('Error verifying passkey:', error);
    res.status(500).json({ success: false, authorized: false, message: 'Server error verifying passkey.' });
  }
};

export const getAuthProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    const wifiAccount = await WifiAccount.findOne({ userId: user._id });

    return res.status(200).json({
      success: true,
      email: user.email,
      isVerified: Boolean(user.isEmailVerified),
      wifiAccess: Boolean(wifiAccount && wifiAccount.wifiStatus === 'active'),
      user,
      wifiAccount,
    });
  } catch (error) {
    console.error('Error fetching auth profile:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

export const revokePasskey = async (req, res) => {
  try {
    const userId = req.user.userId;
    await User.findByIdAndUpdate(userId, {
      $unset: { passkeyHash: '', passkeyIssuedAt: '', passkeyExpiresAt: '' },
      $set: { passkeyPrefix: '' },
    });
    res.status(200).json({ success: true, message: 'Passkey revoked.' });
  } catch (error) {
    console.error('Error revoking passkey:', error);
    res.status(500).json({ success: false, message: 'Failed to revoke passkey.' });
  }
};
