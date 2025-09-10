import express from 'express';
const router = express.Router();
import { authMiddleware } from '../middlewares/authMiddleware';
import * as paymentsController from '../controllers/paymentsController';
router.post('/admin-payments/providers/create', authMiddleware(['ADMIN']), paymentsController.createProvider);
router.get('/admin-payments/providers', authMiddleware(['ADMIN','PARTNER_ADMIN','PARTNER_STAFF']), paymentsController.getAllProviders);
router.put('/admin-payments/providers/update/:id', authMiddleware(['ADMIN']), paymentsController.updateProvider);
router.post('/user-payment-methods/add-payment-method', authMiddleware(['PARTNER_ADMIN']), paymentsController.userAddPaymentMethod);
router.get('/user-payment-methods/get-all', authMiddleware(['PARTNER_ADMIN','PARTNER_STAFF']), paymentsController.getUserPaymentMethods);
// get user transaction
router.get('/user-payment-methods/transactions', authMiddleware(['PARTNER_ADMIN','PARTNER_STAFF']), paymentsController.getUserTransactions);
// get user payment provider
router.get('/user-payment-methods/payment-provider', authMiddleware(['PARTNER_ADMIN','PARTNER_STAFF']), paymentsController.getUserPaymentProvider);
// get partner transactions
router.get('/user-payment-methods/partner-transactions', authMiddleware(['PARTNER_ADMIN']), paymentsController.getPartnerTransactions);
// get transaction logs for admin
router.get('/admin-payment-methods/transactions/logs', authMiddleware(['ADMIN']), paymentsController.getAdminTransactionsLogs);
export default router; 