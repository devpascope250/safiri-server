"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
// import { createServer } from 'http';
// import { Server } from 'socket.io';
const dotenv_1 = __importDefault(require("dotenv"));
const compression_1 = __importDefault(require("compression"));
const helmet_1 = __importDefault(require("helmet"));
dotenv_1.default.config();
const userRoutes_1 = __importDefault(require("./src/routes/userRoutes")); // ✅ Correct ES import
const warehouseRoutes_1 = __importDefault(require("./src/routes/warehouseRoutes")); // ✅ Correct ES import
const orderRoutes_1 = __importDefault(require("./src/routes/orderRoutes")); // ✅ Correct ES import
const deliveryRoutes_1 = __importDefault(require("./src/routes/deliveryRoutes")); // ✅ Correct ES import
const trackingEventRoutes_1 = __importDefault(require("./src/routes/trackingEventRoutes")); // ✅ Correct ES import
const invoicesRoutes_1 = __importDefault(require("./src/routes/invoicesRoutes")); // ✅ Correct ES import
const driverRoutes_1 = __importDefault(require("./src/routes/driverRoutes"));
const vehicleRoutes_1 = __importDefault(require("./src/routes/vehicleRoutes"));
const smsRoutes_1 = __importDefault(require("./src/routes/smsRoutes"));
const packageTypeRoute_1 = __importDefault(require("./src/routes/packageTypeRoute"));
// pricingPackage
const pricingRoutes_1 = __importDefault(require("./src/routes/pricingRoutes"));
const courierRoute_1 = __importDefault(require("./src/routes/courierRoute"));
// payments settings
const paymentSettingsRoute_1 = __importDefault(require("./src/routes/paymentSettingsRoute"));
const cors_1 = __importDefault(require("cors"));
const body_parser_1 = __importDefault(require("body-parser"));
// cookie parse
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const socketService_1 = require("./src/sockets/socketService");
const app = (0, express_1.default)();
// const httpServer = createServer(app);
const { httpServer } = (0, socketService_1.initializeSocket)(app);
// Middleware all many cors in array
app.use((0, cors_1.default)({
    origin: ['http://localhost:3000', 'http://10.0.2.2:5000'], // Add your frontend URLs here
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    credentials: true, // Allow cookies to be sent
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'x-platform']
}));
app.use((0, compression_1.default)());
app.use(body_parser_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.use((0, helmet_1.default)({
    contentSecurityPolicy: false, // APIs don't need CSP unless serving frontend
    referrerPolicy: { policy: 'no-referrer' }, // safer for API, avoid leaking origin
    frameguard: { action: 'deny' }, // good: block clickjacking
    hidePoweredBy: true, // good: hide Express info
    hsts: { maxAge: 31536000, includeSubDomains: true, preload: true }, // good: enforce HTTPS
    noSniff: true, // good: prevent MIME-type sniffing
    ieNoOpen: true, // good: block content download in IE
    dnsPrefetchControl: { allow: false }, // prevent DNS prefetch leaks
    permittedCrossDomainPolicies: { permittedPolicies: "none" } // block Flash-like embedding
}));
app.use((0, cookie_parser_1.default)());
// Middleware to attach Prisma to req
// Add this error handler for Multer specifically
app.use((err, req, res, next) => {
    if (err instanceof multer_1.default.MulterError) {
        return res.status(400).json({ error: err.message });
    }
    next(err);
});
// route for static
app.use('/images', express_1.default.static(path_1.default.join(__dirname, 'uploads')));
// Routes
// for user management
app.use('/api/', userRoutes_1.default);
// for warehouse management
app.use('/api/', warehouseRoutes_1.default);
// for order management
app.use('/api/', orderRoutes_1.default);
// for delivery management
app.use('/api/', deliveryRoutes_1.default);
// for tracking event management
app.use('/api/', trackingEventRoutes_1.default);
// for invoice management
app.use('/api/', invoicesRoutes_1.default);
// for vehicles
app.use('/api/', vehicleRoutes_1.default);
// for drivers
app.use('/api/', driverRoutes_1.default);
// sending of sms
app.use('/api/', smsRoutes_1.default);
// package type
app.use('/api/', packageTypeRoute_1.default);
// pricing route
app.use('/api/', pricingRoutes_1.default);
// courier route
app.use('/api/', courierRoute_1.default);
// for payment settings
app.use('/api/', paymentSettingsRoute_1.default);
// Socket.IO
// io.on('connection', (socket) => {
//   console.log('New client connected');
//   socket.on('trackDelivery', (deliveryId) => {
//     console.log(`Tracking delivery: ${deliveryId}`);
//   });
//   socket.on('disconnect', () => {
//     console.log('Client disconnected');
//   });
// });
app.get('/', (req, res) => {
    // get token from cookies
    // const token = req.cookies.log_token || req.headers.authorization?.split(' ')[1];
    // if (!token) {
    //   return res.status(401).json({ message: 'Unauthorized' });
    // }
    res.status(200).json({ message: 'Welcome to the Logistics Management API' });
});
const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
