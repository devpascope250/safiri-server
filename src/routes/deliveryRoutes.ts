import express  from "express";
import * as deliveryController from "../controllers/deliveryController";
import { authMiddleware } from "../middlewares/authMiddleware";
const router = express.Router();
// create a new delivery
router.post("/delivery", deliveryController.createDelivery);
// get delivery by id
router.get("/delivery/single/:id", deliveryController.getDelivery);
// update delivery by id
router.put("/delivery/:id", deliveryController.updateDelivery);
// delete delivery by id
router.delete("/delivery/:id", deliveryController.deleteDelivery);
router.get("/delivery/driver/assigned/:driverId/:vehicleId",authMiddleware(['ADMIN','PARTNER_ADMIN','PARTNER_STAFF']), deliveryController.getAssignedDeliveries);
router.get("/deliveries/all", authMiddleware(['ADMIN','PARTNER_ADMIN','PARTNER_STAFF']), deliveryController.getAllDeliveries);
// get order delivery cordinates
router.get("/delivery/order/co-ordinates/:id", deliveryController.getOrderDeliveryCoordinates);

// mobile get delivery by mobile App
router.get("/delivery/tracking/mobile/:orderId", deliveryController.getDeliveryByMobile);
// driver
// get delivery assigned to driver
router.get("/delivery/assigned/to/driver/", authMiddleware(['DRIVER']), deliveryController.deliveriesAssignedToDriver);


export default router;