import { Router } from 'express';
import { smsController } from '../controllers/sms.controller';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.post('/send/sms',authMiddleware(['ADMIN','PARTNER_ADMIN','PARTNER_STAFF']), smsController.sendSms.bind(smsController));

export default router;