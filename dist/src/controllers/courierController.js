"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.courierAFetchNearbyRiders = exports.courierFetchAllRiders = exports.courierLocationStatus = exports.courierEnableLocations = exports.courierFetchNearbyRiders = exports.courierFetchOrders = exports.courierFetchPricing = exports.courierUpdatePricing = exports.courierCreatePricing = exports.courierUpdateVehicle = exports.courierGetVehicle = exports.courierRecordVehicle = void 0;
const zod_1 = __importDefault(require("zod"));
const client_1 = require("@prisma/client");
const redisCaches_1 = __importDefault(require("../lib/redisCaches"));
const prisma_1 = __importDefault(require("../lib/prisma"));
const recordVehicleSchema = zod_1.default.object({
    name: zod_1.default.string({ message: "Name is required" }),
    licensePlate: zod_1.default.string({ message: "License plate is required" }),
    // vehicle type as enum
    vehicleType: zod_1.default.nativeEnum(client_1.VehicleType),
    make: zod_1.default.string().nullable().optional(),
    model: zod_1.default.string().nullable().optional(),
    year: zod_1.default.number().nullable().optional(),
    color: zod_1.default.string().nullable().optional(),
    capacity: zod_1.default.number().nullable().optional(),
    status: zod_1.default.nativeEnum(client_1.VehicleStatus),
});
const courierRecordPricingTableSchema = zod_1.default.object({
    serviceType: zod_1.default.nativeEnum(client_1.ServiceType),
    baseFare: zod_1.default.number({ message: "Base fare is required" }),
    perKmRate: zod_1.default.number({ message: "Per km rate is required" }),
    perMinuteRate: zod_1.default.number({ message: "Per minute rate is required" }),
    minimumFare: zod_1.default.number().nullable().optional(),
    minimumKg: zod_1.default.number().nullable().optional(),
    maximumKg: zod_1.default.number().nullable().optional(),
    perPassengerRate: zod_1.default.number().nullable().optional(),
    maximumPassengers: zod_1.default.number().nullable().optional(),
});
const courierRecordVehicle = async (req, res) => {
    var _a, _b, _c, _d, _e;
    try {
        if (!(req === null || req === void 0 ? void 0 : req.user) || ((_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.userType) !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const { name, licensePlate, vehicleType, make, model, year, color, capacity, status } = recordVehicleSchema.parse(req.body);
        // check if vehicle already exists
        const vehicle = await prisma_1.default.vehicle.findUnique({
            where: {
                licensePlate: licensePlate,
            },
        });
        if (vehicle) {
            return res.status(400).json({ message: "Vehicle already exists" });
        }
        const existVeh = await prisma_1.default.vehicle.findFirst({
            where: {
                addedById: (_b = req === null || req === void 0 ? void 0 : req.user) === null || _b === void 0 ? void 0 : _b.id,
                courierId: (_c = req === null || req === void 0 ? void 0 : req.user) === null || _c === void 0 ? void 0 : _c.id
            },
        });
        if (existVeh) {
            return res.status(400).json({ message: "You Already have a vehicle" });
        }
        await prisma_1.default.vehicle.create({
            data: {
                name: name,
                licensePlate: licensePlate,
                vehicleType: vehicleType,
                make: make,
                model: model,
                year: year,
                color: color,
                capacity: capacity,
                status: status,
                addedById: (_d = req === null || req === void 0 ? void 0 : req.user) === null || _d === void 0 ? void 0 : _d.id,
                courierId: (_e = req === null || req === void 0 ? void 0 : req.user) === null || _e === void 0 ? void 0 : _e.id,
            },
        });
        res.status(200).json({ message: "Vehicle added successfully" });
    }
    catch (err) {
        if (err instanceof zod_1.default.ZodError) {
            return res.status(400).json({ message: err.errors[0].message });
        }
        res.status(500).json({ message: "Internal server error" });
    }
};
exports.courierRecordVehicle = courierRecordVehicle;
const courierGetVehicle = async (req, res) => {
    var _a, _b, _c;
    try {
        if (!(req === null || req === void 0 ? void 0 : req.user) || ((_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.userType) !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const vehicles = await prisma_1.default.vehicle.findFirst({
            // where addedBy and courierId equal to req.user.id
            where: {
                addedById: (_b = req.user) === null || _b === void 0 ? void 0 : _b.id,
                courierId: (_c = req.user) === null || _c === void 0 ? void 0 : _c.id
            }
        });
        const newVehi = {
            id: vehicles === null || vehicles === void 0 ? void 0 : vehicles.id,
            name: vehicles === null || vehicles === void 0 ? void 0 : vehicles.name,
            licensePlate: vehicles === null || vehicles === void 0 ? void 0 : vehicles.licensePlate,
            vehicleType: vehicles === null || vehicles === void 0 ? void 0 : vehicles.vehicleType,
            make: vehicles === null || vehicles === void 0 ? void 0 : vehicles.make,
            model: vehicles === null || vehicles === void 0 ? void 0 : vehicles.model,
            year: vehicles === null || vehicles === void 0 ? void 0 : vehicles.year,
            color: vehicles === null || vehicles === void 0 ? void 0 : vehicles.color,
            capacity: (vehicles === null || vehicles === void 0 ? void 0 : vehicles.capacity) ? parseInt(vehicles.capacity.toString()) : null,
            status: vehicles === null || vehicles === void 0 ? void 0 : vehicles.status,
        };
        console.log(vehicles);
        res.status(200).json(newVehi);
    }
    catch (err) {
        res.status(500).json({ message: "Internal server error" });
    }
};
exports.courierGetVehicle = courierGetVehicle;
// update vehicle
const courierUpdateVehicle = async (req, res) => {
    var _a, _b;
    try {
        if (!(req === null || req === void 0 ? void 0 : req.user) || ((_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.userType) !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const { name, licensePlate, vehicleType, make, model, year, color, capacity, status } = recordVehicleSchema.parse(req.body);
        const { vehicleId } = req === null || req === void 0 ? void 0 : req.params;
        // Check if licensePlate exists on other vehicles EXCEPT the current vehicleId
        const existingVehicle = await prisma_1.default.vehicle.findFirst({
            where: {
                licensePlate: licensePlate,
                id: { not: vehicleId } // Use `not` operator inside the field
            }
        });
        if (existingVehicle) {
            return res.status(400).json({ message: 'License plate already registered to another vehicle' });
        }
        // check if vehicle exists
        const vehicle = await prisma_1.default.vehicle.findUnique({
            where: {
                id: vehicleId
            },
        });
        if (!vehicle) {
            return res.status(400).json({ message: "Vehicle does not exist" });
        }
        await prisma_1.default.vehicle.update({
            where: {
                courierId: (_b = req === null || req === void 0 ? void 0 : req.user) === null || _b === void 0 ? void 0 : _b.id,
            },
            data: {
                name: name,
                licensePlate: licensePlate,
                vehicleType: vehicleType,
                make: make,
                model: model,
                year: year,
                color: color,
                capacity: capacity,
                status: status,
            }
        });
        res.status(200).json({ message: "Vehicle updated successfully" });
    }
    catch (err) {
        if (err instanceof zod_1.default.ZodError) {
            return res.status(400).json({ message: err.errors[0].message });
        }
        res.status(500).json({ message: "Internal server error" });
    }
};
exports.courierUpdateVehicle = courierUpdateVehicle;
// create courier pricing
const courierCreatePricing = async (req, res) => {
    var _a, _b, _c;
    try {
        if (!(req === null || req === void 0 ? void 0 : req.user) || ((_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.userType) !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const { serviceType, baseFare, perKmRate, perMinuteRate, minimumFare, minimumKg, maximumKg, perPassengerRate, maximumPassengers } = courierRecordPricingTableSchema.parse(req.body);
        // check if orderCode exists
        const pricing = await prisma_1.default.courierPricingTable.findUnique({
            where: {
                courierId: (_b = req === null || req === void 0 ? void 0 : req.user) === null || _b === void 0 ? void 0 : _b.id,
                // serviceType: serviceType,
            },
        });
        if (pricing) {
            return res.status(400).json({ message: "Pricing already exists" });
        }
        await prisma_1.default.courierPricingTable.create({
            data: {
                courierId: (_c = req === null || req === void 0 ? void 0 : req.user) === null || _c === void 0 ? void 0 : _c.id,
                serviceType: serviceType,
                baseFare: baseFare,
                perKmRate: perKmRate,
                perMinuteRate: perMinuteRate,
                minimumFare: minimumFare,
                minimumKg: minimumKg,
                maximumKg: maximumKg,
                maximumPassengers: maximumPassengers,
                perPassengerRate: perPassengerRate
            }
        });
        res.status(200).json({ message: "Pricing created successfully" });
    }
    catch (err) {
        if (err instanceof zod_1.default.ZodError) {
            return res.status(400).json({ message: err.errors[0].message });
        }
        res.status(500).json({ message: "Internal server error" });
    }
};
exports.courierCreatePricing = courierCreatePricing;
// update courier pricing
const courierUpdatePricing = async (req, res) => {
    var _a, _b;
    try {
        if (!(req === null || req === void 0 ? void 0 : req.user) || ((_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.userType) !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const { serviceType, baseFare, perKmRate, perMinuteRate, minimumFare, minimumKg, maximumKg, perPassengerRate, maximumPassengers } = courierRecordPricingTableSchema.parse(req.body);
        const { pricingId } = req === null || req === void 0 ? void 0 : req.params;
        // check if pricing exists
        const pricing = await prisma_1.default.courierPricingTable.findUnique({
            where: {
                id: pricingId
            },
        });
        if (!pricing) {
            return res.status(400).json({ message: "Pricing does not exist" });
        }
        await prisma_1.default.courierPricingTable.update({
            where: {
                id: pricingId,
                courierId: (_b = req === null || req === void 0 ? void 0 : req.user) === null || _b === void 0 ? void 0 : _b.id,
            },
            data: {
                serviceType: serviceType,
                baseFare: baseFare,
                perKmRate: perKmRate,
                perMinuteRate: perMinuteRate,
                minimumFare: minimumFare,
                minimumKg: minimumKg,
                maximumKg: maximumKg,
                perPassengerRate: perPassengerRate,
                maximumPassengers: maximumPassengers
            }
        });
        res.status(200).json({ message: "Pricing updated successfully" });
    }
    catch (err) {
        if (err instanceof zod_1.default.ZodError) {
            return res.status(400).json({ message: err.errors[0].message });
        }
        res.status(500).json({ message: "Internal server error" });
    }
};
exports.courierUpdatePricing = courierUpdatePricing;
// fetch my pricing
const courierFetchPricing = async (req, res) => {
    var _a, _b;
    try {
        if (!(req === null || req === void 0 ? void 0 : req.user) || ((_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.userType) !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const pricing = await prisma_1.default.courierPricingTable.findFirst({
            where: {
                courierId: (_b = req === null || req === void 0 ? void 0 : req.user) === null || _b === void 0 ? void 0 : _b.id,
            },
        });
        const newPricing = {
            id: pricing === null || pricing === void 0 ? void 0 : pricing.id,
            serviceType: pricing === null || pricing === void 0 ? void 0 : pricing.serviceType,
            baseFare: (pricing === null || pricing === void 0 ? void 0 : pricing.baseFare) ? parseInt(pricing.baseFare.toString()) : null,
            perKmRate: (pricing === null || pricing === void 0 ? void 0 : pricing.perKmRate) ? parseInt(pricing.perKmRate.toString()) : null,
            perMinuteRate: (pricing === null || pricing === void 0 ? void 0 : pricing.perMinuteRate) ? parseInt(pricing.perMinuteRate.toString()) : null,
            minimumFare: (pricing === null || pricing === void 0 ? void 0 : pricing.minimumFare) ? parseInt(pricing.minimumFare.toString()) : null,
            minimumKg: (pricing === null || pricing === void 0 ? void 0 : pricing.minimumKg) ? parseInt(pricing.minimumKg.toString()) : null,
            maximumKg: (pricing === null || pricing === void 0 ? void 0 : pricing.maximumKg) ? parseInt(pricing.maximumKg.toString()) : null,
            perPassengerRate: (pricing === null || pricing === void 0 ? void 0 : pricing.perPassengerRate) ? parseInt(pricing === null || pricing === void 0 ? void 0 : pricing.perPassengerRate.toString()) : null,
            maximumPassengers: (pricing === null || pricing === void 0 ? void 0 : pricing.maximumPassengers) ? parseInt(pricing.maximumPassengers.toString()) : null,
        };
        res.status(200).json(newPricing);
    }
    catch (err) {
        res.status(500).json({ message: "Internal server error" });
    }
};
exports.courierFetchPricing = courierFetchPricing;
// fetch all all courier orders
const courierFetchOrders = async (req, res) => {
    var _a, _b;
    try {
        if (!(req === null || req === void 0 ? void 0 : req.user) || ((_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.userType) !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const orders = await prisma_1.default.courierOrders.findMany({
            where: {
                status: "DELIVERED",
                courierPricing: {
                    courierId: (_b = req === null || req === void 0 ? void 0 : req.user) === null || _b === void 0 ? void 0 : _b.id,
                },
            },
            take: 3, // limit to 3 orders
            include: {
                courierPricing: true,
                courierOrderAddress: true,
            }
        });
        const newOrder = orders.map((order) => {
            return {
                id: order.id,
                orderCode: order.orderCode,
                totalAmount: order.totalAmount,
                origin: order.courierOrderAddress.originName,
                destination: order.courierOrderAddress.destinationName,
            };
        });
        res.status(200).json(newOrder);
    }
    catch (err) {
        res.status(500).json({ message: "Internal server error" });
    }
};
exports.courierFetchOrders = courierFetchOrders;
// get all couriers by nearby
const courierFetchNearbyRiders = async (req, res) => {
    const { lat, lng, serviceType } = req.query;
    try {
        // Authentication check
        if (!req.user || req.user.userType !== "CLIENT") {
            return res.status(401).json({ message: "Unauthorized" });
        }
        // Input validation
        if (!lat || !lng || !serviceType) {
            return res.status(400).json({ message: "Missing required parameters" });
        }
        // Get all couriers within 5km radius (now returns full location data)
        const nearbyCouriers = await redisCaches_1.default.findNearbyRiders(Number(lng), Number(lat), 3, true);
        if (nearbyCouriers.length === 0) {
            return res.status(404).json({ message: "No nearby couriers found" });
        }
        // Extract just the courier IDs for the database query
        const courierIds = nearbyCouriers.map(courier => courier.member);
        // Single query to get all matching couriers
        const filteredCouriers = await prisma_1.default.courierPricingTable.findMany({
            where: {
                OR: [
                    { serviceType: serviceType },
                    { serviceType: "BOTH" }
                ],
                courierId: { in: courierIds },
            },
            include: {
                courier: {
                    include: {
                        courierVehicle: true,
                    }
                }
            },
            take: 15, // limit to 15 couriers
        });
        // Merge Redis location data with database details
        const results = filteredCouriers.map((courier) => {
            var _a, _b, _c, _d, _e, _f;
            // Find the corresponding location data from Redis results
            const locationData = nearbyCouriers.find(nc => nc.member === courier.courierId);
            return {
                courier: {
                    id: courier.courier.id,
                    firstName: courier.courier.firstName,
                    lastName: courier.courier.lastName,
                    phone: courier.courier.phone,
                    distance: locationData === null || locationData === void 0 ? void 0 : locationData.distance, // Include distance in km
                    coordinates: locationData === null || locationData === void 0 ? void 0 : locationData.coordinates, // Include location
                    eta: (_a = locationData === null || locationData === void 0 ? void 0 : locationData.eta) === null || _a === void 0 ? void 0 : _a.taxi, // Include ETA in seconds
                },
                vehicle: {
                    id: (_b = courier.courier.courierVehicle) === null || _b === void 0 ? void 0 : _b.id,
                    name: (_c = courier.courier.courierVehicle) === null || _c === void 0 ? void 0 : _c.name,
                    vehicleType: (_d = courier.courier.courierVehicle) === null || _d === void 0 ? void 0 : _d.vehicleType,
                    licensePlate: (_e = courier.courier.courierVehicle) === null || _e === void 0 ? void 0 : _e.licensePlate,
                    color: (_f = courier.courier.courierVehicle) === null || _f === void 0 ? void 0 : _f.color,
                },
                serviceType: courier.serviceType,
                baseFare: courier.baseFare ? parseInt(courier.baseFare.toString()) : null,
                perKmRate: courier.perKmRate ? parseInt(courier.perKmRate.toString()) : null,
                perMinuteRate: courier.perMinuteRate ? parseInt(courier.perMinuteRate.toString()) : null,
                minimumFare: courier.minimumFare ? parseInt(courier.minimumFare.toString()) : null,
                minimumKg: courier.minimumKg ? parseInt(courier.minimumKg.toString()) : null,
                maximumKg: courier.maximumKg ? parseInt(courier.maximumKg.toString()) : null,
                perPassengerRate: courier.perPassengerRate ? parseInt(courier.perPassengerRate.toString()) : null,
                maximumPassengers: courier.maximumPassengers ? parseInt(courier.maximumPassengers.toString()) : null,
            };
        });
        // Sort by distance (closest first) since Prisma findMany doesn't maintain Redis order
        results.sort((a, b) => (a.courier.distance || Infinity) - (b.courier.distance || Infinity));
        console.log('founded ', nearbyCouriers);
        res.status(200).json(results);
    }
    catch (err) {
        console.error("Error fetching nearby riders:", err);
        res.status(500).json({ message: "Internal server error" });
    }
};
exports.courierFetchNearbyRiders = courierFetchNearbyRiders;
// enable location
const courierEnableLocations = async (req, res) => {
    try {
        // Authentication check
        if (!req.user || req.user.userType !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const { lat, lng } = req.params;
        console.log('enable locations', { lat, lng });
        const { type } = req.query;
        if (!lat || !lng) {
            return res.status(400).json({ message: "Missing required parameters" });
        }
        if (isNaN(Number(lat)) || isNaN(Number(lng))) {
            return res.status(400).json({ message: "Invalid coordinates" });
        }
        const courierId = req.user.id;
        // Use transaction for atomic operations
        const result = await prisma_1.default.$transaction(async (prisma) => {
            const vehicle = await prisma.vehicle.findUnique({
                where: { courierId },
                select: { status: true }
            });
            if (!vehicle) {
                throw new Error("Vehicle not found");
            }
            const newStatus = vehicle.status === "AVAILABLE"
                ? "OUT_OF_SERVICE"
                : "AVAILABLE";
            if (type !== "UPDATE") {
                await prisma.vehicle.update({
                    where: { courierId },
                    data: { status: newStatus }
                });
            }
            return newStatus === "AVAILABLE";
        });
        // Handle Redis based on transaction result
        if (result) {
            await redisCaches_1.default.geoAddRiderLocation(courierId, Number(lng), Number(lat));
        }
        else {
            await redisCaches_1.default.removeRiderLocation(courierId);
        }
        res.status(200).json({ status: result });
    }
    catch (err) {
        console.error("Error enabling location:", err);
        const message = err instanceof Error ? err.message : "Internal server error";
        res.status(500).json({ message });
    }
};
exports.courierEnableLocations = courierEnableLocations;
// get location status
const courierLocationStatus = async (req, res) => {
    try {
        if (!req.user || req.user.userType !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const courierId = req.user.id;
        // Verify Redis connection
        if (!await redisCaches_1.default.healthCheck()) {
            console.error('Redis connection failed');
            throw new Error('Redis unavailable');
        }
        // Check location
        const hasLocation = await redisCaches_1.default.existRiderLocation(courierId);
        // // Get current status
        // const vehicle = await prisma.vehicle.findUnique({
        //     where: { courierId },
        //     select: { status: true }
        // });
        // // Update logic
        // if (!hasLocation) {
        //     if (vehicle?.status === "AVAILABLE") {
        //         console.log('Updating to OUT_OF_SERVICE');
        //         await prisma.vehicle.update({
        //             where: { courierId },
        //             data: { status: "OUT_OF_SERVICE" }
        //         });
        //     }
        // } else {
        //     console.log('Updating to AVAILABLE');
        //     await prisma.vehicle.update({
        //         where: { courierId },
        //         data: { status: "AVAILABLE" }
        //     });
        // }
        return res.status(200).json({
            status: hasLocation
        });
    }
    catch (err) {
        console.error('Endpoint error:', err);
        return res.status(500).json({
            message: "Internal server error",
            error: err instanceof Error ? err.message : String(err)
        });
    }
};
exports.courierLocationStatus = courierLocationStatus;
// get all
const courierFetchAllRiders = async (req, res) => {
    try {
        const riders = await redisCaches_1.default.getAllRidersLocation();
        res.status(200).json(riders);
    }
    catch (err) {
        console.error("Error fetching all riders:", err);
        res.status(500).json({ message: "Internal server error" });
    }
};
exports.courierFetchAllRiders = courierFetchAllRiders;
// get nearby riders
const courierAFetchNearbyRiders = async (req, res) => {
    try {
        const { lat, lng } = req.params;
        const riders = await redisCaches_1.default.findNearbyRiders(Number(lng), Number(lat), 3);
        const newRiders = riders.map((rider) => {
            const destination = {
                lat: rider.coordinates.latitude,
                lng: rider.coordinates.longitude
            };
            const pickup = {
                lat: Number(lat),
                lng: Number(lng)
            };
            return {
                coordinates: rider.coordinates,
                distance: redisCaches_1.default.calculateExactDistance(pickup, destination),
                member: rider.member
            };
        });
        res.status(200).json(riders);
    }
    catch (err) {
        console.error("Error fetching nearby riders:", err);
    }
};
exports.courierAFetchNearbyRiders = courierAFetchNearbyRiders;
