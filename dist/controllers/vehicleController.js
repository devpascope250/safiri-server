"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllVehicleDrivers = exports.deleteVehicle = exports.updateVehicle = exports.createVehicle = exports.getAllVehicles = void 0;
const prisma_1 = __importDefault(require("../lib/prisma"));
const zod_1 = __importDefault(require("zod"));
const vehicleSchema = zod_1.default.object({
    name: zod_1.default.string(),
    licensePlate: zod_1.default.string(),
    vehicleType: zod_1.default.string(),
    make: zod_1.default.string(),
    model: zod_1.default.string(),
    year: zod_1.default.number(),
    color: zod_1.default.string(),
    capacity: zod_1.default.coerce.number(),
    status: zod_1.default.string(),
    isActive: zod_1.default.boolean(),
});
// get all vehicles
const getAllVehicles = async (req, res) => {
    var _a, _b, _c;
    try {
        const partnerId = (_c = (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id) === null || _c === void 0 ? void 0 : _c.toString();
        if (!partnerId) {
            return res.status(400).json({ message: "Missing required user or partner information." });
        }
        const vehicles = await prisma_1.default.vehicle.findMany({
            where: {
                partnerId
            }
        });
        res.status(200).json(vehicles);
    }
    catch (err) {
        res.status(500).json({ message: err });
    }
};
exports.getAllVehicles = getAllVehicles;
const createVehicle = async (req, res) => {
    var _a, _b, _c, _d;
    try {
        const { name, licensePlate, vehicleType, make, model, year, color, capacity, status, isActive } = vehicleSchema.parse(req.body);
        // if plat number exist
        const existingVehicle = await prisma_1.default.vehicle.findUnique({
            where: {
                licensePlate: licensePlate
            }
        });
        if (existingVehicle) {
            return res.status(400).json({ message: "Vehicle with this license plate already exists." });
        }
        const partnerId = (_c = (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id) === null || _c === void 0 ? void 0 : _c.toString();
        const addedById = (_d = req.user) === null || _d === void 0 ? void 0 : _d.id;
        if (!partnerId || !addedById) {
            return res.status(400).json({ message: "Missing required user or partner information." });
        }
        const vehicle = await prisma_1.default.vehicle.create({
            data: {
                partnerId,
                name,
                licensePlate,
                vehicleType: vehicleType,
                make,
                model,
                year,
                color,
                capacity,
                status: status,
                isActive,
                addedById
            }
        });
        res.status(201).json(vehicle);
    }
    catch (err) {
        if (err instanceof zod_1.default.ZodError) {
            res.status(400).json({ message: err.errors[0].message });
        }
        res.status(500).json({ message: err });
    }
};
exports.createVehicle = createVehicle;
// update vehicle
const updateVehicle = async (req, res) => {
    var _a, _b, _c;
    try {
        const { id } = req.params;
        const { name, licensePlate, vehicleType, make, model, year, color, capacity, status, isActive } = vehicleSchema.parse(req.body);
        const partnerId = (_c = (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id) === null || _c === void 0 ? void 0 : _c.toString();
        if (!partnerId) {
            return res.status(400).json({ message: "Missing required user or partner information." });
        }
        // if plat number exist not on id
        const existingVehicle = await prisma_1.default.vehicle.findUnique({
            where: {
                licensePlate: licensePlate
            }
        });
        if (existingVehicle && existingVehicle.id !== id) {
            return res.status(400).json({ message: "Vehicle with this license plate already exists." });
        }
        const vehicle = await prisma_1.default.vehicle.update({
            where: {
                id: id
            },
            data: {
                partnerId,
                name,
                licensePlate,
                vehicleType: vehicleType,
                make,
                model,
                year,
                color,
                capacity,
                status: status,
                isActive
            }
        });
        res.status(200).json(vehicle);
    }
    catch (err) {
        console.log(err);
        if (err instanceof zod_1.default.ZodError) {
            res.status(400).json({ message: err.errors[0].message });
        }
        res.status(500).json({ message: err });
    }
};
exports.updateVehicle = updateVehicle;
// delete vehicle
const deleteVehicle = async (req, res) => {
    var _a, _b, _c;
    try {
        const { id } = req.params;
        const partnerId = (_c = (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id) === null || _c === void 0 ? void 0 : _c.toString();
        if (!partnerId) {
            return res.status(400).json({ message: "Missing required user or partner information." });
        }
        const vehicle = await prisma_1.default.vehicle.delete({
            where: {
                id: id
            }
        });
        res.status(200).json(vehicle);
    }
    catch (err) {
        res.status(500).json({ message: err });
    }
};
exports.deleteVehicle = deleteVehicle;
// get all vehicle with drivers
const getAllVehicleDrivers = async (req, res) => {
    var _a, _b, _c;
    try {
        const partnerId = (_c = (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id) === null || _c === void 0 ? void 0 : _c.toString();
        if (!partnerId) {
            return res.status(400).json({ message: "Missing required user or partner information." });
        }
        const vehicles = await prisma_1.default.vehicle.findMany({
            where: {
                partnerId,
            },
            include: {
                drivers: {
                    where: {
                        isActive: true
                    },
                    include: {
                        driver: {
                            include: {
                                user: true
                            }
                        }
                    }
                }
            }
        });
        const newVehicles = vehicles.map(vehicle => {
            return Object.assign(Object.assign({}, vehicle), { drivers: vehicle.drivers.map(driver => {
                    return {
                        assignedVehicleId: driver.id,
                        id: driver.driver.id,
                        firstName: driver.driver.user.firstName,
                        lastName: driver.driver.user.lastName,
                        licenseNumber: driver.driver.licenseNumber
                    };
                }) });
        });
        res.status(200).json(newVehicles);
    }
    catch (err) {
        res.status(500).json({ message: err });
    }
};
exports.getAllVehicleDrivers = getAllVehicleDrivers;
