"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllIncomming = exports.deleteWarehouseById = exports.updateWarehouseById = exports.getAllActiveWarehouses = exports.getMyWarehouses = exports.getWarehouseById = exports.createWarehouse = exports.getAllWarehousesLocationsMobile = exports.getAllWarehouses = void 0;
const prisma_1 = __importDefault(require("../lib/prisma"));
const zod_1 = require("zod");
const warehouseSchema = zod_1.z.object({
    name: zod_1.z.string({ message: 'Name is required' }).min(1),
    address: zod_1.z.string({ message: 'Address is required' }).min(1),
    city: zod_1.z.string({ message: 'City is required' }).min(1),
    contactPhone: zod_1.z.string()
        .min(10, { message: 'Contact phone must be at least 10 digits' })
        .regex(/^[0-9]+$/, { message: 'Contact phone must contain only numbers' }),
    latitude: zod_1.z.union([
        zod_1.z.number({ message: 'Latitude must be a number' }),
        zod_1.z.string().transform((val) => parseFloat(val))
    ]).refine((val) => !isNaN(val), { message: 'Latitude must be a valid number' }),
    longitude: zod_1.z.union([
        zod_1.z.number({ message: 'Longitude must be a number' }),
        zod_1.z.string().transform((val) => parseFloat(val))
    ]).refine((val) => !isNaN(val), { message: 'Longitude must be a valid number' }),
    isActive: zod_1.z.boolean().optional()
});
const getAllWarehouses = async (req, res) => {
    try {
        const warehouses = await prisma_1.default.warehouse.findMany({
            include: {
                geofence: true,
                partner: {
                    select: {
                        id: true,
                    }
                }
            }
        });
        res.json(warehouses);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch Warehouses' });
    }
};
exports.getAllWarehouses = getAllWarehouses;
const getAllWarehousesLocationsMobile = async (req, res) => {
    try {
        const warehouses = await prisma_1.default.priceRule.findMany({
            where: {
                isActive: true,
            },
            select: {
                id: true,
                pricingMethod: true,
                basePrice: true,
                pricePerItem: true,
                pricePerKg: true,
                pricePerVolume: true,
                minPrice: true,
                partnerId: true,
                isActive: true,
                originWarehouse: {
                    select: {
                        id: true,
                        name: true,
                        city: true,
                        contactPhone: true,
                        latitude: true,
                        longitude: true,
                        createdAt: true,
                        address: true,
                        partnerId: true,
                    }
                },
                destinationWarehouse: {
                    select: {
                        id: true,
                        name: true,
                        city: true,
                        contactPhone: true,
                        latitude: true,
                        longitude: true,
                        createdAt: true,
                        address: true,
                        partnerId: true,
                    }
                },
                partner: {
                    select: {
                        id: true,
                        name: true,
                        logoUrl: true,
                    }
                },
                packageType: {
                    select: {
                        id: true,
                        name: true,
                        description: true,
                        createdAt: true,
                    }
                }
            },
        });
        res.json(warehouses);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch Warehouses' });
    }
};
exports.getAllWarehousesLocationsMobile = getAllWarehousesLocationsMobile;
const createWarehouse = async (req, res) => {
    try {
        if (!req.user || !req.user.partner) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const { name, address, city, contactPhone, latitude, longitude, isActive } = warehouseSchema.parse(req.body);
        await prisma_1.default.warehouse.create({
            data: {
                partnerId: req.user.partner.id,
                name,
                address,
                city,
                contactPhone,
                latitude,
                longitude,
                isActive,
                geofence: {
                    create: {
                        latitude,
                        longitude,
                        radius: 1000,
                    },
                }
            }
        });
        res.status(201).json({ message: 'Warehouse created successfully' });
    }
    catch (err) {
        console.log(err);
        if (err instanceof zod_1.z.ZodError) {
            return res.status(400).json({ message: err.errors[0].message });
        }
        res.status(500).json({ error: 'Failed to create warehouse' });
    }
};
exports.createWarehouse = createWarehouse;
const getWarehouseById = async (req, res) => {
    try {
        const { id } = req.params;
        const warehouse = await prisma_1.default.warehouse.findUnique({
            where: { id: id },
            include: {
                geofence: true,
                partner: true
            }
        });
        res.json(warehouse);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch warehouse' });
    }
};
exports.getWarehouseById = getWarehouseById;
// get my warehouses
const getMyWarehouses = async (req, res) => {
    try {
        const user = req.user;
        if ((user === null || user === void 0 ? void 0 : user.userType) === "ADMIN") {
            if (!user) {
                return res.status(401).json({ error: 'Unauthorized' });
            }
            const warehouses = await prisma_1.default.warehouse.findMany({
                include: {
                    partner: false,
                    geofence: true
                }
            });
            res.json(warehouses);
        }
        else {
            if (!user || !user.partner) {
                return res.status(401).json({ error: 'Unauthorized' });
            }
            const { id } = user.partner;
            const warehouses = await prisma_1.default.warehouse.findMany({
                where: { partnerId: id },
                include: {
                    partner: false,
                    geofence: true
                }
            });
            res.json(warehouses);
        }
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch warehouses' });
    }
};
exports.getMyWarehouses = getMyWarehouses;
const getAllActiveWarehouses = async (req, res) => {
    var _a, _b;
    try {
        const partnerId = (_b = (_a = req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id;
        if (!partnerId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const warehouses = await prisma_1.default.warehouse.findMany({
            where: {
                isActive: true,
                partnerId: partnerId
            },
        });
        res.json(warehouses);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch Warehouses' });
    }
};
exports.getAllActiveWarehouses = getAllActiveWarehouses;
// update warehouse
const updateWarehouseById = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, address, city, contactPhone, latitude, longitude, isActive } = warehouseSchema.parse(req.body);
        const warehouse = await prisma_1.default.warehouse.update({
            where: { id: id },
            data: {
                name,
                address,
                city,
                contactPhone,
                latitude,
                longitude,
                isActive,
                geofence: {
                    update: {
                        latitude,
                        longitude
                    }
                }
            },
        });
        res.json(warehouse);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ message: error.errors[0].message });
        }
        res.status(500).json({ error: 'Failed to update warehouse' });
    }
};
exports.updateWarehouseById = updateWarehouseById;
// delete warehouse
const deleteWarehouseById = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await prisma_1.default.$transaction([
            prisma_1.default.geofence.deleteMany({ where: { warehouseId: id } }),
            prisma_1.default.warehouse.delete({ where: { id } })
        ]);
        res.json(result[1]); // Return the deleted warehouse
    }
    catch (error) {
        console.error('Delete warehouse error:', error);
        if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2025') { // Prisma's "Record not found" error
            return res.status(404).json({ error: 'Warehouse not found' });
        }
        res.status(500).json({
            error: 'Failed to delete warehouse',
            details: error instanceof Error ? error.message : 'Unknown error'
        });
    }
};
exports.deleteWarehouseById = deleteWarehouseById;
// get incomming
const getAllIncomming = async (req, res) => {
    var _a, _b;
    try {
        const incomming = await prisma_1.default.warehouse.findMany({
            where: {
                partnerId: (_b = (_a = req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id,
                incomingDeliveries: {
                    every: {
                        status: 'ASSIGNED'
                    }
                }
            },
            include: {
                incomingDeliveries: {
                    select: {
                        deliveryNumber: true,
                        orderId: true,
                        order: {
                            include: {
                                deliveries: {
                                    include: {
                                        vehicleDriver: {
                                            include: {
                                                driver: {
                                                    select: {
                                                        user: {
                                                            select: {
                                                                firstName: true,
                                                                lastName: true,
                                                                phone: true
                                                            }
                                                        }
                                                    }
                                                },
                                                vehicle: {
                                                    select: {
                                                        licensePlate: true,
                                                        model: true,
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        },
                        originWarehouse: {
                            select: {
                                name: true,
                            }
                        },
                        destinationWarehouse: {
                            select: {
                                name: true,
                            }
                        }
                    },
                }
            }
        });
        res.json(incomming);
    }
    catch (error) {
        console.log(error);
        res.status(500).json({ error: 'Failed to fetch incomming' });
    }
};
exports.getAllIncomming = getAllIncomming;
