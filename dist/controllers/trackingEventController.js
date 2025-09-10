"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createTrackingEvent = createTrackingEvent;
exports.getTrackingEventsByDelivery = getTrackingEventsByDelivery;
const zod_1 = require("zod");
const prisma_1 = __importDefault(require("../lib/prisma"));
const client_1 = require("@prisma/client");
const trackingEventSchema = zod_1.z.object({
    deliveryId: zod_1.z.string(),
    eventType: zod_1.z.nativeEnum(client_1.TrackingEventType),
    locationLat: zod_1.z.number().optional(),
    locationLng: zod_1.z.number().optional(),
    notes: zod_1.z.string().optional(),
});
async function createTrackingEvent(req, res) {
    try {
        const data = trackingEventSchema.parse(req.body);
        // Validate delivery exists
        const delivery = await prisma_1.default.delivery.findUnique({
            where: { id: data.deliveryId },
        });
        if (!delivery) {
            return res.status(404).json({ message: 'Delivery not found' });
        }
        const event = await prisma_1.default.trackingEvent.create({
            data: {
                deliveryId: data.deliveryId,
                eventType: data.eventType,
                locationLat: data.locationLat,
                locationLng: data.locationLng,
                notes: data.notes,
            },
        });
        return res.status(201).json({
            message: 'Tracking event logged',
            trackingEvent: event,
        });
    }
    catch (err) {
        console.error('Error creating tracking event:', err);
        return res.status(400).json({
            message: 'Failed to log tracking event',
            error: (err === null || err === void 0 ? void 0 : err.errors) || (err === null || err === void 0 ? void 0 : err.message) || 'Unknown error',
        });
    }
}
async function getTrackingEventsByDelivery(req, res) {
    const { deliveryId } = req.params;
    try {
        const events = await prisma_1.default.trackingEvent.findMany({
            where: { deliveryId },
            orderBy: { createdAt: 'asc' },
        });
        return res.status(200).json(events);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Failed to fetch tracking events' });
    }
}
