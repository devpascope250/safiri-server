import Router from 'express';
import * as PricingController from '../controllers/packagePricingController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

// GET /api/pricing

router.get('/package-pricings', authMiddleware(['PARTNER_ADMIN']),PricingController.getAllPackagePricing);
// create package pricing
router.post('/package-pricings', authMiddleware(['PARTNER_ADMIN']),PricingController.createPackagePricing);
// upadate 
router.put('/package-pricings/:id', authMiddleware(['PARTNER_ADMIN']),PricingController.updatePackagePricing);
// get only active
router.get('/package-pricings/active', authMiddleware(['PARTNER_ADMIN','PARTNER_STAFF','CLIENT']),PricingController.getActivePackagePricing);

export default router;