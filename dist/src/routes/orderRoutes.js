"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const authMiddleware_1 = require("../middlewares/authMiddleware");
const orderController = __importStar(require("../controllers/orderController"));
const express_1 = require("express");
const upload_1 = require("../middlewares/upload");
const router = (0, express_1.Router)();
// Get all warehouses
router.get('/orders', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.getAllOrders);
// Get warehouse by id
router.get('/orders/:id', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.getOrderById);
// Create new warehouse
router.post('/orders', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.createNewOrder);
// my warehouses
router.get('/orders/my/owner', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.getMyOrders);
// Update warehouse by id
router.put('/orders/:id', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.updateOrder);
// change status of order
router.put('/orders/:id/status', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.changeOrderStatus);
// get pending Order
router.get('/orders/my/owner/pending', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.getAllPendingOrders);
// In your orderRoutes.ts
router.post('/order-item/:orderId', 
// Multer middleware first
(req, res, next) => {
    (0, upload_1.UploadOrderItemImages)(req, res, (err) => {
        if (err) {
            console.error('Multer error:', err);
            return res.status(400).json({ error: err.message });
        }
        next();
    });
}, 
// Then auth middleware
(0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), 
// Then controller
orderController.createNewOrderItem);
// Get all order items
router.get('/order-item/:orderId', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.getAllOrderItems);
// update order item by id
router.put('/order-item/:id', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.updateItemOrder);
// Delete warehouse by id
router.delete('/orders/:id', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.deleteOrder);
router.delete('/order-item/:id', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.deleteOrderItem);
router.post('/delivery/driver/save', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.saveDeliveryDriver);
// calculate orders
router.get('/orders/total/7d', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.totalOrdersWithin7Days);
// total orders within 7 days by partner admin
router.get('/orders/total/7d/partner', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN']), orderController.totalOrdersWithin7DaysPartnerAdmin);
// revenue with 7d
router.get('/orders/revenue/7d', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.totalRevenueWithin7Days);
// revenue with 7d by partner admin
router.get('/orders/revenue/7d/partner', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN', 'ADMIN']), orderController.totalRevenueWithin7DaysPartnerAdmin);
// average delivered with in 7d
router.get('/orders/average-delivered/7d', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_STAFF']), orderController.averageDeliveredWithin7Days);
// average delivered with in 7d by partner admin
router.get('/orders/average-delivered/7d/partner', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN']), orderController.averageDeliveredWithin7DaysPartnerAdmin);
// get recent 6 orders
router.get('/orders/all/recent', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), orderController.getRecentOrders);
// partner admin get all recent orders
router.get('/orders/all/recent/partner', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN']), orderController.getRecentOrdersAdminPartner);
// partner staff get all orders from and come to warehouse
router.get('/orders/outgoing/warehouse', (0, authMiddleware_1.authMiddleware)(['PARTNER_STAFF']), orderController.getAllOutGoingOrdersWarehouse);
// partner staff get all orders from and come to warehouse
router.get('/orders/incomming/warehouse', (0, authMiddleware_1.authMiddleware)(['PARTNER_STAFF']), orderController.getAllIncommingOrdersWarehouse);
// orders pay
router.post("/orders/pay/:orderId", (0, authMiddleware_1.authMiddleware)(['PARTNER_STAFF', 'PARTNER_ADMIN']), orderController.paymentOfOrder);
// order invoice
router.get("/orders/invoice/:orderId", (0, authMiddleware_1.authMiddleware)(['PARTNER_STAFF', 'PARTNER_ADMIN']), orderController.getOrderInvoice);
// mobile App Routes
// create new order
router.post('/orders/create/mobile', (0, authMiddleware_1.authMiddleware)(['CLIENT']), upload_1.UploadOrderItemImages, orderController.createOrderMobile);
// get all orders of user
router.get('/orders/my/mobile', (0, authMiddleware_1.authMiddleware)(['CLIENT']), orderController.getAllOrdersByMobileApp);
// customer submit courier
// router.post('/orders/customer-submit/courier/order', authMiddleware(['CLIENT']), orderController.customerSubmitCourier);
exports.default = router;
