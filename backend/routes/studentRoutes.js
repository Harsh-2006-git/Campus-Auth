import express from 'express';
import { 
  submitProfile, 
  getProfile, 
  updateProfile,
  getAllStudents,
  deleteStudent,
  updateStudentByAdmin
} from '../controllers/studentController.js';
import authMiddleware, { isAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/submit-profile', authMiddleware, submitProfile);
router.get('/profile', authMiddleware, getProfile);
router.put('/update-profile', authMiddleware, updateProfile);

// Admin Routes
router.get('/admin/all', authMiddleware, isAdmin, getAllStudents);
router.delete('/admin/:id', authMiddleware, isAdmin, deleteStudent);
router.put('/admin/:id', authMiddleware, isAdmin, updateStudentByAdmin);

export default router;
