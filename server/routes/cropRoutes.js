import { Router } from 'express';
import {
  createCrop,
  deleteCrop,
  getCropById,
  getMyCrops,
  updateCrop,
} from '../controllers/cropController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(authenticateToken);
router.use(authorizeRoles('farmer'));

router.post('/', createCrop);
router.get('/my-crops', getMyCrops);
router.get('/:id', getCropById);
router.put('/:id', updateCrop);
router.delete('/:id', deleteCrop);

export default router;

