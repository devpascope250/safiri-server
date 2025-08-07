import { authMiddleware } from '../middlewares/authMiddleware';
import * as warehouseController from '../controllers/warehouseController';
import { Router } from 'express';

const router = Router();

// Get all warehouses
router.get('/warehouses', authMiddleware(['ADMIN']), warehouseController.getAllWarehouses);
// Get warehouse by id
router.get('/warehouse/:id', authMiddleware(['ADMIN','PARTNER_ADMIN','PARTNER_STAFF']), warehouseController.getWarehouseById);
// Create new warehouse
router.post('/warehouses', authMiddleware(['ADMIN', 'PARTNER_ADMIN','PARTNER_STAFF']), warehouseController.createWarehouse);
// my warehouses
router.get('/warehouses/my/owner', authMiddleware(['ADMIN', 'PARTNER_ADMIN','PARTNER_STAFF']), warehouseController.getMyWarehouses);
// get all actice
router.get('/warehouses/my/owner/active', authMiddleware(['ADMIN', 'PARTNER_ADMIN','PARTNER_STAFF']), warehouseController.getAllActiveWarehouses);
// Update warehouse by id
router.put('/warehouses/:id', authMiddleware(['ADMIN', 'PARTNER_ADMIN','PARTNER_STAFF']), warehouseController.updateWarehouseById);
// Delete warehouse by id
router.delete('/warehouses/:id', authMiddleware(['ADMIN', 'PARTNER_ADMIN','PARTNER_STAFF']), warehouseController.deleteWarehouseById);
// all incomming
router.get('/warehouses/incomming', authMiddleware(['ADMIN', 'PARTNER_ADMIN','PARTNER_STAFF']), warehouseController.getAllIncomming);


// for mobile App routes

router.get('/warehouse/data/mobile',authMiddleware(['ADMIN', 'PARTNER_ADMIN','PARTNER_STAFF','CLIENT']), warehouseController.getAllWarehousesLocationsMobile);
router.get('/partners/mobile', authMiddleware,warehouseController.getAllWarehousesLocationsMobile);
export default router;