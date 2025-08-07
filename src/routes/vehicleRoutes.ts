import * as vehicleController from '../controllers/vehicleController';
import { Router } from 'express';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

// GET all vehicles
router.get('/vehicles/all', authMiddleware(['PARTNER_ADMIN']), vehicleController.getAllVehicles);
// create vehicle
router.post('/vehicles/add',authMiddleware(['PARTNER_ADMIN']), vehicleController.createVehicle);
// update vehicle
router.put('/vehicles/update/:id',authMiddleware(['PARTNER_ADMIN']), vehicleController.updateVehicle);
// delete vehicle
router.delete('/vehicles/delete/:id', authMiddleware(['PARTNER_ADMIN']), vehicleController.deleteVehicle);
router.get('/vehicle/drivers/all', authMiddleware(['PARTNER_ADMIN','PARTNER_STAFF']), vehicleController.getAllVehicleDrivers);

export default router;