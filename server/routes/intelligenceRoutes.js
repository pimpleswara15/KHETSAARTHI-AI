import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import {
  createAnalysisLog,
  getAnalysisHistory,
  getBuyerMatches,
  getDemandRadar,
  getHarvestClock,
  getImpactMeter,
  getIntelligenceOverview,
  getOrPostProfitLeaks,
  getSurplusRescue,
  postCopilot,
  postNegotiationCoach,
  postPriceSimulator,
  postWhatIfLab,
} from '../controllers/intelligenceController.js';
import {
  createFarmerEnquiry,
  getFarmerEnquiries,
  updateEnquiryStatus,
} from '../controllers/enquiryController.js';

const router = Router();

router.use(authenticateToken);
router.use(authorizeRoles('farmer'));

router.get('/overview', getIntelligenceOverview);
router.get('/demand-radar', getDemandRadar);
router.get('/surplus-rescue', getSurplusRescue);
router.get('/harvest-clock', getHarvestClock);
router.get('/buyer-matches', getBuyerMatches);
router.post('/price-simulator', postPriceSimulator);
router.post('/what-if', postWhatIfLab);
router.post('/negotiation-coach', postNegotiationCoach);
router.get('/profit-leaks', getOrPostProfitLeaks);
router.post('/profit-leaks', getOrPostProfitLeaks);
router.get('/impact-meter', getImpactMeter);
router.post('/copilot', postCopilot);
router.get('/history', getAnalysisHistory);
router.post('/history', createAnalysisLog);

router.get('/enquiries', getFarmerEnquiries);
router.post('/enquiries', createFarmerEnquiry);
router.patch('/enquiries/:id/status', updateEnquiryStatus);

export default router;
