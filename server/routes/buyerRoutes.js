import { Router } from 'express';
import {
  getAvailableCropOpportunities,
  getMyBuyerProfile,
  updateMyBuyerProfile,
} from '../controllers/buyerController.js';
import {
  createBuyerEnquiry,
  getBuyerEnquiries,
  updateEnquiryStatus,
} from '../controllers/enquiryController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/opportunities', authorizeRoles('buyer', 'admin'), getAvailableCropOpportunities);
router.get('/profile', authorizeRoles('buyer'), getMyBuyerProfile);
router.put('/profile', authorizeRoles('buyer'), updateMyBuyerProfile);
router.get('/enquiries', authorizeRoles('buyer'), getBuyerEnquiries);
router.post('/enquiries', authorizeRoles('buyer'), createBuyerEnquiry);
router.patch('/enquiries/:id/status', authorizeRoles('buyer'), updateEnquiryStatus);

export default router;

