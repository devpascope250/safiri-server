"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupDeliverySockets = void 0;
const prisma_1 = require("../utils/prisma");
const setupDeliverySockets = (io) => {
    io.of('/deliveries').on('connection', (socket) => {
        console.log('New delivery tracking connection');
        socket.on('trackDelivery', async (deliveryId) => {
            // Join room for this delivery
            socket.join(`delivery_${deliveryId}`);
            // Send initial delivery data
            const delivery = await prisma_1.prisma.deliveryOrder.findUnique({
                where: { id: deliveryId },
                include: { carrier: true }
            });
            socket.emit('deliveryData', delivery);
        });
        socket.on('disconnect', () => {
            console.log('Delivery tracking disconnected');
        });
    });
};
exports.setupDeliverySockets = setupDeliverySockets;
