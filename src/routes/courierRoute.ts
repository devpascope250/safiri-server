import { authMiddleware } from '../middlewares/authMiddleware';
import { Router } from 'express';
import * as courierController from '../controllers/courierController';


const courierRouter = Router();
// routes for mobile App
courierRouter.post('/courier/create/vehicle', authMiddleware(['CARRIER']), courierController.courierRecordVehicle);
courierRouter.get('/courier/get/vehicles', authMiddleware(['CARRIER']), courierController.courierGetVehicle);
courierRouter.put('/courier/vehicles/:vehicleId', authMiddleware(['CARRIER']), courierController.courierUpdateVehicle);
// pricing roues
courierRouter.post('/courier/create/pricing', authMiddleware(['CARRIER']), courierController.courierCreatePricing);
courierRouter.put('/courier/update/pricing/:pricingId', authMiddleware(['CARRIER']), courierController.courierUpdatePricing);
courierRouter.get('/courier/get/pricing', authMiddleware(['CARRIER']), courierController.courierFetchPricing);

// get all courier orders
courierRouter.get('/courier/get/first/three/orders', authMiddleware(['CARRIER']), courierController.courierFetchOrders);

// get all riders nearby
courierRouter.get('/courier/get/riders/nearby', authMiddleware(['CLIENT']), courierController.courierFetchNearbyRiders);
// courier enable locations
courierRouter.put('/courier/enable/location/:lat/:lng', authMiddleware(['CARRIER']), courierController.courierEnableLocations);
// COURIER GET LOCATION STATUS\
courierRouter.get('/courier/get/location/status', authMiddleware(['CARRIER']), courierController.courierLocationStatus);
// getAl
courierRouter.get('/courier/get/all/riders', courierController.courierFetchAllRiders);
// get nearbyRider
courierRouter.get('/courier/get/nearby/:lat/:lng', courierController.courierAFetchNearbyRiders);
export default courierRouter;