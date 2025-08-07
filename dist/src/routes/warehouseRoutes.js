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
const warehouseController = __importStar(require("../controllers/warehouseController"));
const express_1 = require("express");
const router = (0, express_1.Router)();
// Get all warehouses
router.get('/warehouses', (0, authMiddleware_1.authMiddleware)(['ADMIN']), warehouseController.getAllWarehouses);
// Get warehouse by id
router.get('/warehouse/:id', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), warehouseController.getWarehouseById);
// Create new warehouse
router.post('/warehouses', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), warehouseController.createWarehouse);
// my warehouses
router.get('/warehouses/my/owner', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), warehouseController.getMyWarehouses);
// get all actice
router.get('/warehouses/my/owner/active', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), warehouseController.getAllActiveWarehouses);
// Update warehouse by id
router.put('/warehouses/:id', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), warehouseController.updateWarehouseById);
// Delete warehouse by id
router.delete('/warehouses/:id', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), warehouseController.deleteWarehouseById);
// all incomming
router.get('/warehouses/incomming', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), warehouseController.getAllIncomming);
// for mobile App routes
router.get('/warehouse/data/mobile', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF', 'CLIENT']), warehouseController.getAllWarehousesLocationsMobile);
router.get('/partners/mobile', authMiddleware_1.authMiddleware, warehouseController.getAllWarehousesLocationsMobile);
exports.default = router;
