"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const trackingEventController_1 = require("../controllers/trackingEventController");
const router = (0, express_1.Router)();
// Create a new tracking event
router.post('/create-tracking', trackingEventController_1.createTrackingEvent);
// Get tracking events by delivery
router.get('/get-tracking-events/:deliveryId', trackingEventController_1.getTrackingEventsByDelivery);
exports.default = router;
