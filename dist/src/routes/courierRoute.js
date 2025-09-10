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
const express_1 = require("express");
const courierController = __importStar(require("../controllers/courierController"));
const courierRouter = (0, express_1.Router)();
// routes for mobile App
courierRouter.post('/courier/create/vehicle', (0, authMiddleware_1.authMiddleware)(['CARRIER']), courierController.courierRecordVehicle);
courierRouter.get('/courier/get/vehicles', (0, authMiddleware_1.authMiddleware)(['CARRIER']), courierController.courierGetVehicle);
courierRouter.put('/courier/vehicles/:vehicleId', (0, authMiddleware_1.authMiddleware)(['CARRIER']), courierController.courierUpdateVehicle);
// pricing roues
courierRouter.post('/courier/create/pricing', (0, authMiddleware_1.authMiddleware)(['CARRIER']), courierController.courierCreatePricing);
courierRouter.put('/courier/update/pricing/:pricingId', (0, authMiddleware_1.authMiddleware)(['CARRIER']), courierController.courierUpdatePricing);
courierRouter.get('/courier/get/pricing', (0, authMiddleware_1.authMiddleware)(['CARRIER']), courierController.courierFetchPricing);
// get all courier orders
courierRouter.get('/courier/get/first/three/orders', (0, authMiddleware_1.authMiddleware)(['CARRIER']), courierController.courierFetchOrders);
// get all riders nearby
courierRouter.get('/courier/get/riders/nearby', (0, authMiddleware_1.authMiddleware)(['CLIENT']), courierController.courierFetchNearbyRiders);
// courier enable locations
courierRouter.put('/courier/enable/location/:lat/:lng', (0, authMiddleware_1.authMiddleware)(['CARRIER']), courierController.courierEnableLocations);
// COURIER GET LOCATION STATUS\
courierRouter.get('/courier/get/location/status', (0, authMiddleware_1.authMiddleware)(['CARRIER']), courierController.courierLocationStatus);
// getAl
courierRouter.get('/courier/get/all/riders', courierController.courierFetchAllRiders);
// get nearbyRider
courierRouter.get('/courier/get/nearby/:lat/:lng', courierController.courierAFetchNearbyRiders);
exports.default = courierRouter;
