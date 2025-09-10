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
            methods: ['GET', 'POST', 'PUT'],
            credentials: true
        },
    });
    // Web namespace (e.g., used by frontend like Next.js)
    const webNamespace = io.of('/web');
    webNamespace.use(async (socket, next) => {
        const token = socket.handshake.auth.token;
        const rawPlatform = socket.handshake.headers['x-platform'];
        const platform = typeof rawPlatform === 'string' ? rawPlatform : 'WEB';
        if (!token) {
            console.log('WEB AUTH FAILED: No token provided');
            // Emit token_expired to inform the client
            socket.emit('token_expired');
            return next(new Error('Unauthorized'));
        }
        try {
            const user = await (0, authMiddleware_1.verifyIoUserToken)(token, platform);
            if (!user || !user.warehouseId || !user.partnerId) {
                console.log('WEB AUTH FAILED: Missing user permissions');
                socket.emit('token_expired');
                return next(new Error('Invalid permissions'));
            }
            // Attach user data to socket
            socket.data.user = {
                id: user.id,
                warehouseId: user.warehouseId,
                partnerId: user.partnerId,
                userType: user.userType
            };
            console.log('WEB AUTH SUCCESS for user:', user.id);
            // Auto-join rooms
            socket.join(`partner_${user.partnerId}`);
            socket.join(`warehouse_${user.warehouseId}`);
            socket.join(`user_${user.id}`);
            next(); // ✅ Authentication passed
        }
        catch (error) {
            console.log('WEB AUTH FAILED: Token invalid or expired');
            socket.emit('token_expired'); // 👈 Notify client to refresh token
            return next(new Error('Authentication failed'));
        }
    });
    webNamespace.on('connection', (socket) => {
        console.log('New Web client connected');
        handleWebConnection(socket);
    });
    // Mobile namespace (Flutter app)
    const mobileNamespace = io.of('/mobile');
    mobileNamespace.use(async (socket, next) => {
        const token = socket.handshake.auth.token;
        const rawPlatform = socket.handshake.headers['x-platform'];
        const platform = typeof rawPlatform === 'string' ? rawPlatform : 'MOBILE-APP';
        if (!token) {
            console.log('MOBILE AUTH FAILED: No token');
            socket.emit('token_expired');
            return next(new Error('Unauthorized'));
        }
        try {
            const user = await (0, authMiddleware_1.verifyIoUserToken)(token, platform);
            if (!user) {
                console.log(token);
                console.log('MOBILE AUTH FAILED: Missing user permissions');
                socket.emit('token_expired');
                return next(new Error('Invalid permissions'));
            }
            socket.data.user = {
                id: user.id,
                warehouseId: user.warehouseId,
                partnerId: user.partnerId,
                userType: user.userType
            };
            socket.join(`user_${user.id}`);
            if (user.userType)
                socket.join(`user_type_${user.userType}`);
            console.log('MOBILE AUTH SUCCESS:', user.id);
            next();
        }
        catch (error) {
            console.error('MOBILE SOCKET AUTH FAILED:', error);
            socket.emit('token_expired');
            next(new Error('Authentication failed'));
        }
    });
    mobileNamespace.on('connection', (socket) => {
        var _a;
        console.log('Mobile client connected:', (_a = socket.data.user) === null || _a === void 0 ? void 0 : _a.id);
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
    // update delivery status
    socket.on('mobile:updateDeliveryStatus', (deliveryId) => {
        console.log('delivery status connected');
        socket.join(`delivery_${deliveryId}`);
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
