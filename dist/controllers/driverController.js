"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordTrackingEvents = exports.getVehicleAssignedToDriver = exports.addVehicleToDriver = exports.StatusVehicleAssigned = exports.deleteDriver = exports.updateDriver = exports.createDriver = exports.getDrivers = void 0;
const prisma_1 = __importDefault(require("../lib/prisma"));
const zod_1 = require("zod");
const auth_1 = require("../utils/auth");
const paths_1 = require("../utils/paths");
const socketService_1 = require("../sockets/socketService");
const DriverSchema = zod_1.z.object({
    firstName: zod_1.z.string(),
    lastName: zod_1.z.string(),
    email: zod_1.z.string().email(),
    phone: zod_1.z.string().length(10),
    licenseNumber: zod_1.z.string(),
    licenseExpiry: zod_1.z.string(),
    status: zod_1.z.string(),
    isActive: zod_1.z.string().optional(),
    vehicleId: zod_1.z.string().optional(),
});
// get drivers
const getDrivers = async (req, res) => {
    var _a, _b;
    const partnerId = (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id;
    if (!partnerId) {
        return res.status(400).json({ message: 'Missing required partner information.' });
    }
    try {
        const drivers = await prisma_1.default.driver.findMany({
            where: {
                partnerId,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        phone: true,
                        profilePicture: true,
                        isActive: true,
                    }
                },
                vehicleAssignments: {
                    include: {
                        vehicle: {
                            select: {
                                id: true,
                                make: true,
                                name: true,
                                licensePlate: true,
                                model: true,
                            }
                        }
                    }
                }
            }
        });
        const newDriver = drivers.map((driver) => {
            var _a;
            return {
                id: driver.id,
                firstName: driver.user.firstName,
                lastName: driver.user.lastName,
                email: driver.user.email,
                phone: driver.user.phone,
                profilePicture: driver.user.profilePicture ? `${process.env.BACKEND_URL}/images/${driver.user.profilePicture}` : '',
                licenseNumber: driver.licenseNumber,
                // to date without time
                licenseExpiry: (_a = driver.licenseExpiry) === null || _a === void 0 ? void 0 : _a.toISOString().split('T')[0],
                status: driver.status,
                isActive: driver.isActive,
                vehicles: driver.vehicleAssignments.map((vehicleAssignment) => {
                    return {
                        assignedVehicleId: vehicleAssignment.id,
                        make: vehicleAssignment.vehicle.make,
                        name: vehicleAssignment.vehicle.name,
                        licensePlate: vehicleAssignment.vehicle.licensePlate,
                        model: vehicleAssignment.vehicle.model,
                        isActive: vehicleAssignment.isActive,
                    };
                })
            };
        });
        res.status(200).json(newDriver);
    }
    catch (err) {
        res.status(500).json({ message: 'Error fetching drivers' });
    }
};
exports.getDrivers = getDrivers;
const createDriver = async (req, res) => {
    var _a, _b, _c, _d, _e, _f;
    const files = req.files;
    const profilePicPath = (_c = (_b = (_a = files === null || files === void 0 ? void 0 : files.profilePicture) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.filename) !== null && _c !== void 0 ? _c : undefined;
    const { firstName, lastName, email, phone, licenseNumber, licenseExpiry, status, vehicleId, isActive } = DriverSchema.parse(req.body);
    // if email exist
    const emailExist = await prisma_1.default.user.findUnique({
        where: {
            email,
        },
    });
    if (emailExist) {
        (0, paths_1.cleanupUploadedFiles)(files);
        return res.status(400).json({ message: 'Email already exist for other driver or user' });
    }
    // license exist
    const licenseExist = await prisma_1.default.driver.findFirst({
        where: {
            licenseNumber
        },
    });
    if (licenseExist) {
        (0, paths_1.cleanupUploadedFiles)(files);
        return res.status(400).json({ message: 'License number already exist for other driver' });
    }
    const formattedLicenseExpiry = new Date(licenseExpiry).toISOString();
    try {
        const password = await (0, auth_1.hashPassword)('1234567890');
        const partnerId = (_e = (_d = req === null || req === void 0 ? void 0 : req.user) === null || _d === void 0 ? void 0 : _d.partner) === null || _e === void 0 ? void 0 : _e.id;
        const addedById = (_f = req === null || req === void 0 ? void 0 : req.user) === null || _f === void 0 ? void 0 : _f.id;
        if (!partnerId || !addedById) {
            (0, paths_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ message: 'Missing required user or partner information.' });
        }
        await prisma_1.default.$transaction(async (tx) => {
            const driver = await tx.user.create({
                data: {
                    firstName,
                    lastName,
                    email,
                    phone,
                    password,
                    partnerId,
                    userType: 'DRIVER',
                    profilePicture: profilePicPath,
                },
            });
            const drv = await tx.driver.create({
                data: {
                    partnerId,
                    userId: driver.id,
                    licenseNumber,
                    licenseExpiry: formattedLicenseExpiry,
                    status: status,
                    isActive: isActive === "true" ? true : false,
                    addedById,
                },
            });
            // if (vehicleId) {
            await tx.vehicleDriver.create({
                data: {
                    driverId: drv.id,
                    vehicleId: vehicleId,
                    approvedById: addedById
                },
            });
            // }
        });
        res.status(201).json({ message: 'Driver created successfully' });
    }
    catch (err) {
        (0, paths_1.cleanupUploadedFiles)(files);
        if (err instanceof zod_1.z.ZodError) {
            res.status(400).json({ message: err.errors[0].message });
        }
        else {
            res.status(500).json({ message: 'Internal server error' });
        }
    }
};
exports.createDriver = createDriver;
// update driver
const updateDriver = async (req, res) => {
    var _a, _b, _c;
    const files = req.files;
    const profilePicPath = (_c = (_b = (_a = files === null || files === void 0 ? void 0 : files.profilePicture) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.filename) !== null && _c !== void 0 ? _c : undefined;
    const { id } = req.params;
    const { firstName, lastName, email, phone, licenseNumber, licenseExpiry, status, isActive } = DriverSchema.parse(req.body);
    try {
        // if email exist
        const emailExist = await prisma_1.default.user.findUnique({
            where: {
                email,
            },
        });
        if (emailExist && emailExist.id !== id) {
            (0, paths_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ message: 'Email already exist for other driver or user' });
        }
        const formattedLicenseExpiry = new Date(licenseExpiry).toISOString();
        await prisma_1.default.$transaction(async (tx) => {
            const driver = await tx.user.update({
                where: {
                    id,
                },
                data: {
                    firstName,
                    lastName,
                    email,
                    phone,
                    profilePicture: profilePicPath
                },
            });
            await tx.driver.update({
                where: {
                    userId: id,
                },
                data: {
                    licenseNumber,
                    licenseExpiry: formattedLicenseExpiry,
                    status: status,
                    isActive: isActive === "true" ? true : false,
                },
            });
        });
        res.status(200).json({ message: 'Driver updated successfully' });
    }
    catch (err) {
        (0, paths_1.cleanupUploadedFiles)(files);
        if (err instanceof zod_1.z.ZodError) {
            res.status(400).json({ message: err.errors[0].message });
        }
        else {
            res.status(500).json({ message: 'Internal server error' });
        }
    }
};
exports.updateDriver = updateDriver;
// delete driver
const deleteDriver = async (req, res) => {
    const { id } = req.params;
    try {
        // get exist
        const getDriver = await prisma_1.default.user.findUnique({
            where: {
                id: id,
            },
            include: {
                driverProfile: true,
            }
        });
        await prisma_1.default.$transaction(async (tx) => {
            var _a;
            await tx.vehicleDriver.deleteMany({
                where: {
                    driverId: (_a = getDriver === null || getDriver === void 0 ? void 0 : getDriver.driverProfile) === null || _a === void 0 ? void 0 : _a.id,
                }
            });
            await tx.driver.delete({
                where: {
                    userId: id,
                },
            });
            await tx.user.delete({
                where: {
                    id,
                },
            });
            if ((getDriver === null || getDriver === void 0 ? void 0 : getDriver.profilePicture) && (0, paths_1.imageFileExists)(getDriver === null || getDriver === void 0 ? void 0 : getDriver.profilePicture)) {
                (0, paths_1.deleteImage)(getDriver === null || getDriver === void 0 ? void 0 : getDriver.profilePicture);
            }
        });
        res.status(200).json({ message: 'Driver deleted successfully' });
    }
    catch (err) {
        res.status(500).json({ message: 'Error deleting driver' });
    }
};
exports.deleteDriver = deleteDriver;
const StatusVehicleAssigned = async (req, res) => {
    const { assignedVehicleId } = req.body;
    try {
        const get_status = await prisma_1.default.vehicleDriver.findUnique({
            where: {
                id: assignedVehicleId,
            },
        });
        if (get_status === null || get_status === void 0 ? void 0 : get_status.isActive) {
            await prisma_1.default.vehicleDriver.update({
                where: {
                    id: assignedVehicleId,
                },
                data: {
                    isActive: false,
                },
            });
        }
        else {
            await prisma_1.default.vehicleDriver.update({
                where: {
                    id: assignedVehicleId,
                },
                data: {
                    isActive: true,
                }
            });
        }
        res.status(200).json({ message: 'Status updated successfully' });
    }
    catch (err) {
        res.status(500).json({ message: 'Error updating status' });
    }
};
exports.StatusVehicleAssigned = StatusVehicleAssigned;
// assign vehicle to driver 
const addVehicleToDriver = async (req, res) => {
    var _a, _b, _c;
    const { driverId, vehicleId } = req.body;
    // if exist
    const exist = await prisma_1.default.vehicleDriver.findFirst({
        where: {
            driverId,
            vehicleId,
        }
    });
    if (exist) {
        return res.status(400).json({ message: 'Vehicle already assigned to driver' });
    }
    try {
        const userId = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.id;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        const response = await prisma_1.default.vehicleDriver.create({
            data: {
                approvedById: userId,
                driverId,
                vehicleId,
                isActive: true
            }
        });
        // get vehicleDriver id include vehicle
        const vehicleDriver = await prisma_1.default.vehicleDriver.findUnique({
            where: {
                id: response.id,
            },
            include: {
                vehicle: true,
            }
        });
        res.status(200).json({
            assignedVehicleId: vehicleDriver === null || vehicleDriver === void 0 ? void 0 : vehicleDriver.id,
            make: (_b = vehicleDriver === null || vehicleDriver === void 0 ? void 0 : vehicleDriver.vehicle) === null || _b === void 0 ? void 0 : _b.make,
            name: (_c = vehicleDriver === null || vehicleDriver === void 0 ? void 0 : vehicleDriver.vehicle) === null || _c === void 0 ? void 0 : _c.name,
            licensePlate: vehicleDriver === null || vehicleDriver === void 0 ? void 0 : vehicleDriver.vehicle.licensePlate,
            model: vehicleDriver === null || vehicleDriver === void 0 ? void 0 : vehicleDriver.vehicle.model,
            isActive: vehicleDriver === null || vehicleDriver === void 0 ? void 0 : vehicleDriver.isActive,
        });
    }
    catch (err) {
        console.log(err);
        res.status(500).json({ message: 'Error assigning vehicle' });
    }
};
exports.addVehicleToDriver = addVehicleToDriver;
// get all assigned vehicles to driver
const getVehicleAssignedToDriver = async (req, res) => {
    var _a, _b;
    try {
        if (!(req === null || req === void 0 ? void 0 : req.user) && ((_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.userType) === "DRIVER") {
            return res.status(401).json({ message: 'You`re not Authorized' });
        }
        const getAllVehicles = await prisma_1.default.vehicle.findMany({
            where: {
                drivers: {
                    some: {
                        driver: {
                            userId: (_b = req === null || req === void 0 ? void 0 : req.user) === null || _b === void 0 ? void 0 : _b.id,
                        }
                    }
                }
            },
            select: {
                id: true,
                licensePlate: true,
                name: true,
                make: true,
                model: true,
                year: true,
            }
        });
        res.status(200).json(getAllVehicles);
    }
    catch (err) {
        console.log(err);
    }
};
exports.getVehicleAssignedToDriver = getVehicleAssignedToDriver;
const recordTrackingEvents = async (req, res) => {
    var _a;
    const { lat, lng } = req.body;
    const { deliveryId } = req.params;
    try {
        const userId = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.id;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        await prisma_1.default.trackingEvent.create({
            data: {
                eventType: "LOCATION_UPDATE",
                deliveryId: deliveryId,
                locationLat: lat,
                locationLng: lng,
            }
        });
        (0, socketService_1.getIO)().of('/mobile')
            .to(`delivery_${deliveryId}`)
            .emit('web:trackDelivery', { deliveryId, lat, lng });
        res.status(200).json({ message: 'Tracking event recorded successfully' });
    }
    catch (err) {
        res.status(500).json({ message: 'Error recording tracking event' });
    }
};
exports.recordTrackingEvents = recordTrackingEvents;
