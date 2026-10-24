import Application from '../models/Application.js';

export const registerApp = async (req, res) => {
  try {
    const { name, description, requestedFields, redirectUris } = req.body;
    const developerId = req.user.userId;

    const newApp = new Application({
      name,
      description,
      developerId,
      requestedFields,
      redirectUris,
      status: 'pending'
    });

    await newApp.save();

    res.status(201).json({
      success: true,
      message: 'Application registration request submitted successfully.',
      app: newApp
    });
  } catch (error) {
    console.error('App registration error:', error);
    res.status(500).json({ success: false, message: 'Server error during app registration.' });
  }
};

export const getMyAppDetails = async (req, res) => {
  try {
    const developerId = req.user.userId;
    const apps = await Application.find({ developerId });

    res.status(200).json({ success: true, apps });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

export const getAllApps = async (req, res) => {
  try {
    const apps = await Application.find().populate('developerId', 'name email');
    res.status(200).json({ success: true, apps });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching all apps.' });
  }
};

// Admin Methods
export const getPendingApps = async (req, res) => {
  try {
    const apps = await Application.find({ status: 'pending' }).populate('developerId', 'name email');
    res.status(200).json({ success: true, apps });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

export const approveApp = async (req, res) => {
  try {
    const { appId } = req.params;
    const { status } = req.body; // 'approved' or 'rejected'
    
    const app = await Application.findById(appId);
    if (!app) {
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }

    app.status = status;
    app.approvedBy = req.user.userId;
    
    // Allow admin to modify requested fields before approval
    if (req.body.requestedFields) {
      app.requestedFields = req.body.requestedFields;
    }
    
    await app.save();

    res.status(200).json({
      success: true,
      message: `Application ${status} successfully.`,
      app
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};
