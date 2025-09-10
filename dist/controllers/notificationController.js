"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createNotification = createNotification;
exports.getNotificationsByUser = getNotificationsByUser;
exports.markAsRead = markAsRead;
exports.deleteNotification = deleteNotification;
exports.sendNotification = sendNotification;
const prisma_1 = __importDefault(require("../lib/prisma"));
const zod_1 = require("zod");
// Schema validation for creating a notification
const notificationSchema = zod_1.z.object({
    userId: zod_1.z.string(),
    title: zod_1.z.string(),
    message: zod_1.z.string(),
    type: zod_1.z.enum(['INFO', 'WARNING', 'ALERT', 'SUCCESS', 'ERROR']),
    relatedEntityType: zod_1.z.enum([
        'USER', 'PARTNER', 'WAREHOUSE', 'ORDER', 'DELIVERY', 'INVOICE'
    ]),
    relatedEntityId: zod_1.z.string(),
    orderId: zod_1.z.string().optional(),
});
async function createNotification(req, res) {
    try {
        const data = notificationSchema.parse(req.body);
        const notification = await prisma_1.default.notification.create({
            data,
        });
        res.status(201).json({
            message: 'Notification created successfully',
            notification,
        });
    }
    catch (error) {
        console.error(error);
        res.status(400).json({
            message: 'Failed to create notification',
            error: error.message,
        });
    }
}
async function getNotificationsByUser(req, res) {
    const { userId } = req.params;
    try {
        const notifications = await prisma_1.default.notification.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
        });
        res.status(200).json(notifications);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to fetch notifications' });
    }
}
async function markAsRead(req, res) {
    const { id } = req.params;
    try {
        const updated = await prisma_1.default.notification.update({
            where: { id },
            data: { isRead: true },
        });
        res.status(200).json({ message: 'Notification marked as read', updated });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to mark as read' });
    }
}
async function deleteNotification(req, res) {
    const { id } = req.params;
    try {
        await prisma_1.default.notification.delete({ where: { id } });
        res.status(200).json({ message: 'Notification deleted successfully' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to delete notification' });
    }
}
async function sendNotification({ userId, title, message, type, relatedEntityType, relatedEntityId, orderId, }) {
    return await prisma_1.default.notification.create({
        data: {
            userId,
            title,
            message,
            type,
            relatedEntityType,
            relatedEntityId,
            orderId,
        },
    });
}
