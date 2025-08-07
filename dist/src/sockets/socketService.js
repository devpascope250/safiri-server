"use strict";
// import { Server } from 'socket.io';
// import { createServer } from 'http';
// import express from 'express';
Object.defineProperty(exports, "__esModule", { value: true });
exports.emitToRoom = exports.emitToClient = exports.getIO = exports.initializeSocket = void 0;
// let io: Server;
// export const initializeSocket = (app: express.Application) => {
//   const httpServer = createServer(app);
//   io = new Server(httpServer, {
//     cors: {
//       origin: '*',
//       methods: ['GET', 'POST'],
//       credentials: true
//     },
//   });
//   io.on('connection', (socket) => {
//     console.log('New client connected');
//     socket.on('disconnect', () => {
//       console.log('Client disconnected');
//     });
//   });
//   return { httpServer, io };
// };
// export const getIO = () => {
//   if (!io) {
//     throw new Error('Socket.io not initialized!');
//   }
//   return io;
// };
const socket_io_1 = require("socket.io");
const http_1 = require("http");
const authMiddleware_1 = require("../middlewares/authMiddleware");
let io;
const initializeSocket = (app) => {
    const httpServer = (0, http_1.createServer)(app);
    io = new socket_io_1.Server(httpServer, {
        path: '/socket.io',
        cors: {
            origin: '*', // Adjust based on your needs
            methods: ['GET', 'POST'],
            credentials: true
        },
    });
    // Server-side verification
    io.of('/staff').use(async (socket, next) => {
        const token = socket.handshake.auth.token;
        if (!token)
            return next(new Error('Unauthorized'));
        try {
            const user = await (0, authMiddleware_1.verifyIoUserToken)(token);
            if (!user || !user.warehouseId || !user.partnerId) {
                return next(new Error('Invalid permissions'));
            }
            // Attach user data to socket
            socket.data.user = {
                id: user.id,
                warehouseId: user.warehouseId,
                partnerId: user.partnerId,
                userType: user.userType
            };
            // Auto-join rooms
            socket.join(`partner_${user.partnerId.toString()}`);
            socket.join(`warehouse_${user.warehouseId.toString()}`);
            next();
        }
        catch (error) {
            next(new Error('Authentication failed'));
        }
    });
    io.of('/staff').on('connection', (socket) => {
        console.log('Staff client connected:', socket.data.user);
        // Handle staff-specific events here
        socket.on('disconnect', () => {
            console.log('Staff client disconnected:', socket.id);
        });
    });
    // Web namespace (Next.js frontend)
    const webNamespace = io.of('/web');
    webNamespace.on('connection', (socket) => {
        console.log('New Web client connected');
        handleWebConnection(socket);
    });
    // Mobile namespace (Flutter app)
    const mobileNamespace = io.of('/mobile');
    mobileNamespace.on('connection', (socket) => {
        console.log('New Mobile client connected');
        handleMobileConnection(socket);
    });
    return { httpServer, io };
};
exports.initializeSocket = initializeSocket;
// Web client (Next.js) connection handler
function handleWebConnection(socket) {
    // Web-specific events
    socket.on('web:joinRoom', (roomId) => {
        socket.join(roomId);
        console.log(`Web client joined room ${roomId}`);
    });
    socket.on('web:trackDelivery', (deliveryId) => {
        console.log(`Web client tracking delivery: ${deliveryId}`);
        socket.join(`delivery_${deliveryId}`);
    });
    socket.on('disconnect', () => {
        console.log('Web client disconnected');
    });
}
// Mobile client (Flutter) connection handler
// Update mobile connection handler
function handleMobileConnection(socket) {
    // Auto-join staff rooms from socket.data.user
    socket.on('mobile:joinRoom', (roomId) => {
        socket.join(roomId);
        console.log(`Mobile client joined ${roomId}`);
    });
    // Location updates
    socket.on('mobile:locationUpdate', (data) => {
        const { warehouseId } = socket.data.user;
        // Validate the delivery belongs to worker's warehouse
        socket.to(`delivery_${data.deliveryId}`).emit('web:locationUpdate', data);
    });
    socket.on('disconnect', () => {
        console.log('Mobile client disconnected');
    });
}
const getIO = () => {
    if (!io) {
        throw new Error('Socket.io not initialized!');
    }
    return io;
};
exports.getIO = getIO;
// Helper function to emit to specific client type
const emitToClient = (clientType, event, data) => {
    const namespace = clientType === 'web' ? io.of('/web') : io.of('/mobile');
    namespace.emit(event, data);
};
exports.emitToClient = emitToClient;
// Helper function to emit to specific room in a namespace
const emitToRoom = (clientType, room, event, data) => {
    const namespace = clientType === 'web' ? io.of('/web') : io.of('/mobile');
    namespace.to(room).emit(event, data);
};
exports.emitToRoom = emitToRoom;
