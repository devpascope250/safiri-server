import { Router } from 'express';
import { createTrackingEvent, getTrackingEventsByDelivery} from '../controllers/trackingEventController';

const router = Router();

// Create a new tracking event
router.post('/create-tracking', createTrackingEvent);
// Get tracking events by delivery
router.get('/get-tracking-events/:deliveryId', getTrackingEventsByDelivery);

export default router;
