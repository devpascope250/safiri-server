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
export default router;