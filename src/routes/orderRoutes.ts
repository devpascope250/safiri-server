import { authMiddleware } from '../middlewares/authMiddleware';
import * as orderController from '../controllers/orderController';
import { Router } from 'express';
import { UploadOrderItemImages } from '../middlewares/upload';
import { uploadOrderItems } from '../middlewares/orderItemUploader';

const router = Router();

// Get all warehouses
router.get('/orders', authMiddleware(['ADMIN','PARTNER_ADMIN','PARTNER_STAFF']), orderController.getAllOrders);
// Get warehouse by id
router.get('/orders/:id', authMiddleware(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.getOrderById);
// Create new warehouse
router.post('/orders', authMiddleware(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.createNewOrder);
// my warehouses
router.get('/orders/my/owner', authMiddleware(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.getMyOrders);
// Update warehouse by id
router.put('/orders/:id', authMiddleware(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.updateOrder);
// change status of order
router.put('/orders/:id/status', authMiddleware(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.changeOrderStatus);
// get pending Order
router.get('/orders/my/owner/pending', authMiddleware(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.getAllPendingOrders);
// In your orderRoutes.ts
router.post(
    '/order-item/:orderId',
    // Multer middleware first
    (req, res, next) => {
        UploadOrderItemImages(req as any, res as any, (err: any) => {
            if (err) {
                console.error('Multer error:', err);
                return res.status(400).json({ error: err.message });
            }
            next();
        });
    },
    // Then auth middleware
    authMiddleware(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']),
    // Then controller
    orderController.createNewOrderItem
);
// Get all order items
router.get('/order-item/:orderId', authMiddleware(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.getAllOrderItems);
// update order item by id
router.put('/order-item/:id', authMiddleware(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.updateItemOrder);
// Delete warehouse by id
router.delete('/orders/:id', authMiddleware(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.deleteOrder);
router.delete('/order-item/:id', authMiddleware(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.deleteOrderItem);
router.post('/delivery/driver/save', authMiddleware(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.saveDeliveryDriver);
// calculate orders

router.get('/orders/total/7d', authMiddleware(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.totalOrdersWithin7Days);
// total orders within 7 days by partner admin
router.get('/orders/total/7d/partner', authMiddleware(['PARTNER_ADMIN']), orderController.totalOrdersWithin7DaysPartnerAdmin);
// revenue with 7d
router.get('/orders/revenue/7d', authMiddleware(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.totalRevenueWithin7Days);
// revenue with 7d by partner admin
router.get('/orders/revenue/7d/partner', authMiddleware(['PARTNER_ADMIN','ADMIN']), orderController.totalRevenueWithin7DaysPartnerAdmin);
// average delivered with in 7d
router.get('/orders/average-delivered/7d', authMiddleware(['ADMIN', 'PARTNER_STAFF']), orderController.averageDeliveredWithin7Days);
// average delivered with in 7d by partner admin
router.get('/orders/average-delivered/7d/partner', authMiddleware(['PARTNER_ADMIN']), orderController.averageDeliveredWithin7DaysPartnerAdmin);
// get recent 6 orders
router.get('/orders/all/recent', authMiddleware(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.getRecentOrders);
// partner admin get all recent orders
router.get('/orders/all/recent/partner', authMiddleware(['PARTNER_ADMIN']), orderController.getRecentOrdersAdminPartner);
// partner staff get all orders from and come to warehouse
router.get('/orders/outgoing/warehouse', authMiddleware(['PARTNER_STAFF']), orderController.getAllOutGoingOrdersWarehouse);
// partner staff get all orders from and come to warehouse
router.get('/orders/incomming/warehouse', authMiddleware(['PARTNER_STAFF']), orderController.getAllIncommingOrdersWarehouse);
// orders pay
router.post("/orders/pay/:orderId", authMiddleware(['PARTNER_STAFF','PARTNER_ADMIN']), orderController.paymentOfOrder);
// order invoice
router.get("/orders/invoice/:orderId", authMiddleware(['PARTNER_STAFF','PARTNER_ADMIN']), orderController.getOrderInvoice);

// mobile App Routes
// create new order
router.post('/orders/create/mobile', authMiddleware(['CLIENT']), UploadOrderItemImages, orderController.createOrderMobile);
// get all orders of user
router.get('/orders/my/mobile', authMiddleware(['CLIENT']), orderController.getAllOrdersByMobileApp);

// customer submit courier
// router.post('/orders/customer-submit/courier/order', authMiddleware(['CLIENT']), orderController.customerSubmitCourier);
export default router;