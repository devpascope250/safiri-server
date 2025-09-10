import express from 'express';
// import { createServer } from 'http';
// import { Server } from 'socket.io';
import dotenv from 'dotenv';
import compression from 'compression';
import helmet from 'helmet';
dotenv.config();
import userRoutes from './src/routes/userRoutes'; // ✅ Correct ES import
import warehouseRoutes from './src/routes/warehouseRoutes'; // ✅ Correct ES import
import orderRoutes from './src/routes/orderRoutes'; // ✅ Correct ES import
import deliveryRoutes from './src/routes/deliveryRoutes'; // ✅ Correct ES import
import trackingEventRoutes from './src/routes/trackingEventRoutes'; // ✅ Correct ES import
import invoiceRoutes from './src/routes/invoicesRoutes'; // ✅ Correct ES import
import driverRoutes from './src/routes/driverRoutes';
import vehicleRoutes from './src/routes/vehicleRoutes';
import smsRoutes from './src/routes/smsRoutes';
import packageTypeRoute from './src/routes/packageTypeRoute';
// pricingPackage
import pricingRoutes from './src/routes/pricingRoutes';
import courierRouter from './src/routes/courierRoute';
// payments settings
import paymentSettings from './src/routes/paymentSettingsRoute';
import cors from 'cors';
import bodyParser from 'body-parser';
// cookie parse
import cookieParse from 'cookie-parser';
import multer from 'multer';
import path from 'path';
import { initializeSocket } from './src/sockets/socketService';
const app = express();
// const httpServer = createServer(app);
const { httpServer } = initializeSocket(app);

// Middleware all many cors in array
app.use(cors({
  origin: ['http://localhost:3000','http://10.0.2.2:5000'], // Add your frontend URLs here
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  credentials: true, // Allow cookies to be sent
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'x-platform']
}));
app.use(compression());
app.use(bodyParser.json());
app.use(express.urlencoded({ extended: true }));

app.use(helmet({
  contentSecurityPolicy: false, // APIs don't need CSP unless serving frontend
  referrerPolicy: { policy: 'no-referrer' }, // safer for API, avoid leaking origin
  frameguard: { action: 'deny' },            // good: block clickjacking
  hidePoweredBy: true,                       // good: hide Express info
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true }, // good: enforce HTTPS
  noSniff: true,                             // good: prevent MIME-type sniffing
  ieNoOpen: true,                            // good: block content download in IE
  dnsPrefetchControl: { allow: false },      // prevent DNS prefetch leaks
  permittedCrossDomainPolicies: { permittedPolicies: "none" } // block Flash-like embedding
}));
app.use(cookieParse());

// Middleware to attach Prisma to req

// Add this error handler for Multer specifically
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message });
  }
  next(err);
});
// route for static
app.use('/images', express.static(path.join(__dirname,'uploads')));

// Routes
// for user management
app.use('/api/', userRoutes);
// for warehouse management
app.use('/api/', warehouseRoutes);
// for order management
app.use('/api/', orderRoutes);
// for delivery management
app.use('/api/', deliveryRoutes);
// for tracking event management
app.use('/api/', trackingEventRoutes);
// for invoice management
app.use('/api/', invoiceRoutes);
// for vehicles
app.use('/api/', vehicleRoutes);
// for drivers
app.use('/api/', driverRoutes);
// sending of sms
app.use('/api/', smsRoutes);
// package type
app.use('/api/', packageTypeRoute);
// pricing route
app.use('/api/', pricingRoutes);
// courier route
app.use('/api/', courierRouter);
// for payment settings
app.use('/api/', paymentSettings);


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
