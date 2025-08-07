import * as driverController from '../controllers/driverController';
import { Router } from 'express';
import { authMiddleware } from '../middlewares/authMiddleware';
import { uploadUserAndPartnerImages } from '../middlewares/upload';

const router = Router();
// get all drivers
router.get('/drivers/all', authMiddleware(['PARTNER_ADMIN']), driverController.getDrivers);
// create new driver
router.post('/drivers/add', authMiddleware(['PARTNER_ADMIN']), uploadUserAndPartnerImages, driverController.createDriver);
// update driver
router.put('/drivers/update/:id', authMiddleware(['PARTNER_ADMIN']),uploadUserAndPartnerImages, driverController.updateDriver);
// delete driver
router.delete('/drivers/delete/:id', authMiddleware(['PARTNER_ADMIN']), driverController.deleteDriver);
// delete vehicle  assigned to driver assignedVehicleId
router.post('/drivers/vehicle/status', authMiddleware(['PARTNER_ADMIN']), driverController.StatusVehicleAssigned);
// asign vehicle to driver
router.post('/drivers/vehicle/add', authMiddleware(['PARTNER_ADMIN']), driverController.addVehicleToDriver);

// get assigned vehicles
router.get('/driver/assigned/vehicles', authMiddleware(['DRIVER']), driverController.getVehicleAssignedToDriver);
// record tracking events
router.post('/driver/trackings/:deliveryId/events', authMiddleware(['DRIVER']), driverController.recordTrackingEvents);
export default router;