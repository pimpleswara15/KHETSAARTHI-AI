import { Router } from 'express';
import {
  getAdminVerificationRequests,
  getMyVerificationStatus,
  reviewVerificationRequest,
  submitOptionalVerification,
} from '../controllers/verificationController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { uploadVerificationDoc } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(authenticateToken);

// Farmer optional verification routes
router.get('/my-status', authorizeRoles('farmer'), getMyVerificationStatus);
router.post(
  '/submit',
  authorizeRoles('farmer'),
  uploadVerificationDoc.single('document'),
  submitOptionalVerification
);

// Admin-only verification review routes
router.get('/admin/list', authorizeRoles('admin'), getAdminVerificationRequests);
router.patch('/admin/:id/review', authorizeRoles('admin'), reviewVerificationRequest);

export default router;

