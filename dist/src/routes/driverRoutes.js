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
const driverController = __importStar(require("../controllers/driverController"));
const express_1 = require("express");
const authMiddleware_1 = require("../middlewares/authMiddleware");
const upload_1 = require("../middlewares/upload");
const router = (0, express_1.Router)();
// get all drivers
router.get('/drivers/all', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN']), driverController.getDrivers);
// create new driver
router.post('/drivers/add', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN']), upload_1.uploadUserAndPartnerImages, driverController.createDriver);
// update driver
router.put('/drivers/update/:id', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN']), upload_1.uploadUserAndPartnerImages, driverController.updateDriver);
// delete driver
router.delete('/drivers/delete/:id', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN']), driverController.deleteDriver);
// delete vehicle  assigned to driver assignedVehicleId
router.post('/drivers/vehicle/status', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN']), driverController.StatusVehicleAssigned);
// asign vehicle to driver
router.post('/drivers/vehicle/add', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN']), driverController.addVehicleToDriver);
// get assigned vehicles
router.get('/driver/assigned/vehicles', (0, authMiddleware_1.authMiddleware)(['DRIVER']), driverController.getVehicleAssignedToDriver);
// record tracking events
router.post('/driver/trackings/:deliveryId/events', (0, authMiddleware_1.authMiddleware)(['DRIVER']), driverController.recordTrackingEvents);
exports.default = router;
