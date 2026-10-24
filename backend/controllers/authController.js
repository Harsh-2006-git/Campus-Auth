import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const googleAuth = async (req, res) => {
  const { credential } = req.body;
  try {
    // Verify the credential token from Google
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const { sub, email, name, picture } = payload;
    
    // Check for allowed domains or specific admin email
    let role = '';
    
    // Explicit Admin Check from ENV (supports comma-separated list)
    const adminEmails = process.env.ADMIN_EMAIL ? process.env.ADMIN_EMAIL.split(',').map(e => e.trim()) : [];
    
    if (adminEmails.includes(email)) {
      role = 'admin';
    } 
    /* Testing Phase: Commented out domain restriction
    else if (email.endsWith('@mitsgwl.ac.in')) {
      role = 'student';
    } else if (email.endsWith('@mitsgwalior.in')) {
      role = 'admin';
    } else {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied. Please use your official college email ID.' 
      });
    }
    */
    else {
      // Default to student role for all other emails during testing
      role = 'student';
    }

    // Check if user already exists
    let user = await User.findOne({ googleId: sub });
    
    if (!user) {
      // Create new user if they don't exist
      user = await User.create({
        googleId: sub,
        email,
        name,
        picture,
        role
      });
    } else {
      // Always synchronize the role and profile info during login
      let changed = false;
      if (user.role !== role) {
        user.role = role;
        changed = true;
      }
      if (user.name !== name || user.picture !== picture) {
        user.name = name;
        user.picture = picture;
        changed = true;
      }
      if (changed) {
        await user.save();
      }
    }

    // Create a JWT for the local session
    // If student and profile not complete, mark token as restricted
    const isRestricted = (role === 'student' && !user?.isProfileComplete);
    
    const token = jwt.sign(
      { 
        userId: user._id, 
        role: user.role,
        isProfileComplete: user.isProfileComplete,
        restricted: isRestricted
      },
      process.env.JWT_SECRET || 'secretkey',
      { expiresIn: isRestricted ? '1h' : '7d' } // Short-lived token for onboarding
    );

    res.status(200).json({
      success: true,
      result: user,
      token,
      onboardingRequired: isRestricted
    });
  } catch (error) {
    console.error('Error verifying Google Token:', error);
    res.status(401).json({ success: false, message: 'Invalid Authentication' });
  }
};
