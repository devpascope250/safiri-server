import Router from 'express';
import * as packageTypeController from '../controllers/packageTypeController';
import { authMiddleware } from '../middlewares/authMiddleware';

const packageTypeRoute = Router();

// packageTypeRoute.use(authMiddleware);


packageTypeRoute.get('/package-types/active', packageTypeController.getAllPackageType);
packageTypeRoute.get('/package-types/admin', packageTypeController.getAllPackageTypeAdmin);
// create new package type
packageTypeRoute.post('/package-type', authMiddleware(['ADMIN']), packageTypeController.createPackageType);
// update package type
packageTypeRoute.put('/package-type/:id', authMiddleware(['ADMIN']), packageTypeController.updatePackageType);
// delete package type
packageTypeRoute.delete('/package-type', authMiddleware(['ADMIN']), packageTypeController.deletePackageType);
// get all package-type-by-order
packageTypeRoute.get('/package-type-by-order/pricing-rule/:id', packageTypeController.getAllPackageTypeByOrder);
export default packageTypeRoute;