"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deliveriesAssignedToDriver = exports.getDeliveryByMobile = exports.getOrderDeliveryCoordinates = exports.getAllDeliveries = exports.getAssignedDeliveries = exports.deleteDelivery = void 0;
exports.createDelivery = createDelivery;
exports.updateDelivery = updateDelivery;
exports.getDelivery = getDelivery;
const generators_1 = require("../utils/generators");
const prisma_1 = __importDefault(require("../lib/prisma"));
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
const { deliveryQrCode } = (0, generators_1.generateOrderIdentifiers)();
const deliverySchema = zod_1.z.object({
    orderId: zod_1.z.string(),
    carrierId: zod_1.z.string().optional(),
    originWarehouseId: zod_1.z.string(),
    destinationWarehouseId: zod_1.z.string(),
    status: zod_1.z.enum([
        'PENDING',
        'ASSIGNED',
        'PICKED_UP',
        'IN_TRANSIT',
        'AT_WAREHOUSE',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
        'FAILED',
        'RETURNED',
    ]).optional(),
    proofOfDelivery: zod_1.z.string().optional(), // optional and should be a URL
    vehicleDriverId: zod_1.z.string()
});
async function createDelivery(req, res) {
    var _a;
    const deliveryNumber = `DLV-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    try {
        // ✅ Validate and parse input data
        const input = deliverySchema.parse(req.body);
        // ✅ Create the delivery
        const delivery = await prisma_1.default.delivery.create({
            data: {
                qrCode: deliveryQrCode,
                orderId: input.orderId,
                carrierId: input.carrierId,
                originWarehouseId: input.originWarehouseId,
                destinationWarehouseId: input.destinationWarehouseId,
                status: (_a = input.status) !== null && _a !== void 0 ? _a : client_1.DeliveryStatus.PENDING,
                proofOfDelivery: input.proofOfDelivery,
                deliveryNumber,
                vehicleDriverId: input.vehicleDriverId, // Set to null or a valid driver ID if available
            },
        });
        return res.status(201).json({
            message: 'Delivery created successfully',
            delivery,
        });
    }
    catch (err) {
        console.error('Delivery creation failed:', err);
        return res.status(400).json({
            message: 'Failed to create delivery',
            error: (err === null || err === void 0 ? void 0 : err.errors) || (err === null || err === void 0 ? void 0 : err.message) || 'Unknown error',
        });
    }
}
const updateDeliverySchema = zod_1.z.object({
    status: zod_1.z.enum([
        'PENDING',
        'ASSIGNED',
        'PICKED_UP',
        'IN_TRANSIT',
        'AT_WAREHOUSE',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
        'FAILED',
        'RETURNED',
    ]).optional(),
    proofOfDelivery: zod_1.z.string().optional(),
});
async function updateDelivery(req, res) {
    const { id } = req.params;
    try {
        const data = updateDeliverySchema.parse(req.body);
        // Check if delivery exists
        const existing = await prisma_1.default.delivery.findUnique({ where: { id } });
        if (!existing) {
            return res.status(404).json({ message: 'Delivery not found' });
        }
        // Update delivery
        const updatedDelivery = await prisma_1.default.delivery.update({
            where: { id },
            data: {
                status: data.status,
                proofOfDelivery: data.proofOfDelivery,
            },
        });
        return res.status(200).json({
            message: 'Delivery updated successfully',
            delivery: updatedDelivery,
        });
    }
    catch (err) {
        console.error('Error updating delivery:', err);
        return res.status(400).json({
            message: 'Failed to update delivery',
            error: (err === null || err === void 0 ? void 0 : err.errors) || (err === null || err === void 0 ? void 0 : err.message) || 'Unknown error',
        });
    }
}
const deleteDelivery = async (req, res) => {
    const { id } = req.params;
    try {
        const delivery = await prisma_1.default.delivery.delete({
            where: { id },
        });
        res.status(200).json(delivery);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error", error: err.message });
    }
};
exports.deleteDelivery = deleteDelivery;
const getAssignedDeliveries = async (req, res) => {
    const { driverId, vehicleId } = req.params;
    try {
        const getVehicleDriveId = await prisma_1.default.vehicleDriver.findUnique({
            where: {
                vehicleId_driverId: {
                    vehicleId: vehicleId,
                    driverId: driverId
                }
            }
        });
        if (!getVehicleDriveId) {
            return res.status(404).json({ message: 'Driver not found' });
        }
        // count number of deliveries with ASSIGNED status
        const assignedDeliveries = await prisma_1.default.delivery.count({
            where: {
                vehicleDriverId: getVehicleDriveId.id,
                status: 'ASSIGNED'
            }
        });
        res.status(200).json({ assignedDeliveries });
    }
    catch (err) {
        console.log(err);
        res.status(500).json({ message: 'Internal server error' });
    }
};
exports.getAssignedDeliveries = getAssignedDeliveries;
// get all deliveries includes orders
const getAllDeliveries = async (req, res) => {
    var _a, _b, _c, _d;
    const warehouseId = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.warehouseId;
    const role = (_b = req === null || req === void 0 ? void 0 : req.user) === null || _b === void 0 ? void 0 : _b.userType;
    try {
        const partnerId = (_d = (_c = req === null || req === void 0 ? void 0 : req.user) === null || _c === void 0 ? void 0 : _c.partner) === null || _d === void 0 ? void 0 : _d.id;
        const deliveries = await prisma_1.default.delivery.findMany({
            where: {
                order: {
                    originWarehouseId: warehouseId && role === "PARTNER_STAFF" ? warehouseId : undefined,
                    partner: {
                        id: partnerId,
                    },
                },
            },
            include: {
                order: {
                    include: {
                        partner: true,
                    },
                },
                destinationWarehouse: {
                    select: {
                        name: true,
                    },
                },
                originWarehouse: {
                    select: {
                        name: true,
                    },
                },
            },
        });
        const newDeliveries = deliveries.map((delivery) => {
            var _a;
            return {
                id: delivery.id,
                orderId: delivery.orderId,
                deliveryNumber: delivery.deliveryNumber,
                recipientName: delivery.order.recipientName,
                deliveryType: delivery.order.deliveryType,
                status: delivery.status,
                originWarehouseName: delivery.originWarehouse.name,
                destinationWarehouseName: (_a = delivery === null || delivery === void 0 ? void 0 : delivery.destinationWarehouse) === null || _a === void 0 ? void 0 : _a.name,
                createdAt: delivery.createdAt,
            };
        });
        res.status(200).json(newDeliveries);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error", error: err.message });
    }
};
exports.getAllDeliveries = getAllDeliveries;
async function getDelivery(req, res) {
    var _a, _b, _c, _d;
    const { id } = req.params;
    const warehouseId = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.warehouseId;
    const role = (_b = req === null || req === void 0 ? void 0 : req.user) === null || _b === void 0 ? void 0 : _b.userType;
    try {
        const partnerId = (_d = (_c = req === null || req === void 0 ? void 0 : req.user) === null || _c === void 0 ? void 0 : _c.partner) === null || _d === void 0 ? void 0 : _d.id;
        const deliveries = await prisma_1.default.delivery.findMany({
            where: {
                order: {
                    originWarehouseId: warehouseId && role === "PARTNER_STAFF" ? warehouseId : undefined,
                    partner: {
                        id: partnerId,
                    },
                    deliveries: {
                        some: {
                            id: id,
                        },
                    }
                },
            },
            include: {
                order: {
                    include: {
                        partner: true,
                    },
                },
                destinationWarehouse: {
                    select: {
                        name: true,
                    },
                },
                originWarehouse: {
                    select: {
                        name: true,
                    },
                },
            },
        });
        const newDeliveries = deliveries.map((delivery) => {
            var _a;
            return {
                id: delivery.id,
                orderId: delivery.orderId,
                deliveryNumber: delivery.deliveryNumber,
                recipientName: delivery.order.recipientName,
                deliveryType: delivery.order.deliveryType,
                status: delivery.status,
                originWarehouseName: delivery.originWarehouse.name,
                destinationWarehouseName: (_a = delivery === null || delivery === void 0 ? void 0 : delivery.destinationWarehouse) === null || _a === void 0 ? void 0 : _a.name,
                createdAt: delivery.createdAt,
            };
        });
        res.status(200).json(newDeliveries);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error", error: err.message });
    }
}
// get order through delivery with its cordinates
const getOrderDeliveryCoordinates = async (req, res) => {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r;
    const { id } = req.params;
    try {
        const delivery = await prisma_1.default.delivery.findUnique({
            where: {
                id: id,
                trackingEvents: {
                    some: {
                        eventType: 'LEFT_WAREHOUSE'
                    }
                }
            },
            include: {
                order: {
                    include: {
                        originWarehouse: {
                            select: {
                                id: true,
                                name: true,
                                latitude: true,
                                longitude: true,
                            },
                        },
                        destinationWarehouse: {
                            select: {
                                id: true,
                                name: true,
                                latitude: true,
                                longitude: true,
                            },
                        },
                    },
                },
                trackingEvents: {
                    orderBy: {
                        createdAt: "desc",
                    },
                    select: {
                        locationLat: true,
                        locationLng: true
                    }
                },
            },
        });
        if (!delivery) {
            const delivery = await prisma_1.default.delivery.findUnique({
                where: {
                    id: id,
                },
                include: {
                    order: {
                        include: {
                            originWarehouse: {
                                select: {
                                    id: true,
                                    name: true,
                                    latitude: true,
                                    longitude: true,
                                },
                            },
                            destinationWarehouse: {
                                select: {
                                    id: true,
                                    name: true,
                                    latitude: true,
                                    longitude: true,
                                },
                            },
                        },
                    },
                    trackingEvents: {
                        orderBy: {
                            createdAt: "desc",
                        },
                        select: {
                            locationLat: true,
                            locationLng: true
                        }
                    },
                },
            });
            if (!delivery) {
                return res.status(404).json({ message: "Delivery not found" });
            }
            const newDelivery = {
                originWarehouse: {
                    id: delivery.order.originWarehouse.id,
                    name: delivery.order.originWarehouse.name,
                    latitude: delivery.order.originWarehouse.latitude,
                    longitude: delivery.order.originWarehouse.longitude,
                },
                destinationWarehouse: {
                    id: (_b = (_a = delivery === null || delivery === void 0 ? void 0 : delivery.order) === null || _a === void 0 ? void 0 : _a.destinationWarehouse) === null || _b === void 0 ? void 0 : _b.id,
                    name: (_d = (_c = delivery === null || delivery === void 0 ? void 0 : delivery.order) === null || _c === void 0 ? void 0 : _c.destinationWarehouse) === null || _d === void 0 ? void 0 : _d.name,
                    latitude: (_f = (_e = delivery === null || delivery === void 0 ? void 0 : delivery.order) === null || _e === void 0 ? void 0 : _e.destinationWarehouse) === null || _f === void 0 ? void 0 : _f.latitude,
                    longitude: (_h = (_g = delivery === null || delivery === void 0 ? void 0 : delivery.order) === null || _g === void 0 ? void 0 : _g.destinationWarehouse) === null || _h === void 0 ? void 0 : _h.longitude,
                }
            };
            return res.status(200).json(newDelivery);
        }
        const newDeliveries = {
            originWarehouse: {
                id: delivery.order.originWarehouse.id,
                name: delivery.order.originWarehouse.name,
                latitude: delivery.order.originWarehouse.latitude,
                longitude: delivery.order.originWarehouse.longitude,
            },
            destinationWarehouse: {
                id: (_k = (_j = delivery === null || delivery === void 0 ? void 0 : delivery.order) === null || _j === void 0 ? void 0 : _j.destinationWarehouse) === null || _k === void 0 ? void 0 : _k.id,
                name: (_m = (_l = delivery === null || delivery === void 0 ? void 0 : delivery.order) === null || _l === void 0 ? void 0 : _l.destinationWarehouse) === null || _m === void 0 ? void 0 : _m.name,
                latitude: (_p = (_o = delivery === null || delivery === void 0 ? void 0 : delivery.order) === null || _o === void 0 ? void 0 : _o.destinationWarehouse) === null || _p === void 0 ? void 0 : _p.latitude,
                longitude: (_r = (_q = delivery === null || delivery === void 0 ? void 0 : delivery.order) === null || _q === void 0 ? void 0 : _q.destinationWarehouse) === null || _r === void 0 ? void 0 : _r.longitude,
            },
            // get only first event
            trackingEvents: {
                latitude: delivery.trackingEvents[0].locationLat,
                longitude: delivery.trackingEvents[0].locationLng,
            },
        };
        res.status(200).json(newDeliveries);
    }
    catch (err) {
        console.error(err);
    }
};
exports.getOrderDeliveryCoordinates = getOrderDeliveryCoordinates;
// trcking delivery by order id
const getDeliveryByMobile = async (req, res) => {
    try {
        const orderId = req.params.orderId;
        if (!orderId) {
            return res.status(400).json({ message: "The Order is not existed" });
        }
        const delivery = await prisma_1.default.delivery.findFirst({
            where: {
                orderId: orderId.toString(),
            },
            select: {
                id: true,
                status: true,
                qrCode: true,
                trackingEvents: {
                    orderBy: {
                        createdAt: "desc",
                    },
                    select: {
                        locationLat: true,
                        locationLng: true,
                        eventType: true,
                        deliveryId: true,
                        createdAt: true,
                    }
                },
                vehicleDriver: {
                    select: {
                        vehicle: {
                            select: {
                                name: true,
                                licensePlate: true,
                            }
                        },
                        driver: {
                            select: {
                                user: {
                                    select: {
                                        firstName: true,
                                        lastName: true,
                                        email: true,
                                        phone: true,
                                    }
                                }
                            }
                        }
                    },
                }
            },
        });
        const newDelivery = {
            id: delivery === null || delivery === void 0 ? void 0 : delivery.id,
            status: delivery === null || delivery === void 0 ? void 0 : delivery.status,
            qrCode: delivery === null || delivery === void 0 ? void 0 : delivery.qrCode,
            trackingEvents: delivery === null || delivery === void 0 ? void 0 : delivery.trackingEvents[0],
            driver: delivery === null || delivery === void 0 ? void 0 : delivery.vehicleDriver.driver.user,
            vehicle: delivery === null || delivery === void 0 ? void 0 : delivery.vehicleDriver.vehicle,
        };
        res.status(200).json(newDelivery);
    }
    catch (err) {
        console.error(err);
    }
};
exports.getDeliveryByMobile = getDeliveryByMobile;
// get delivery assigned to driver
const deliveriesAssignedToDriver = async (req, res) => {
    var _a, _b;
    try {
        if (!(req === null || req === void 0 ? void 0 : req.user) && ((_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.userType) === "DRIVER") {
            return res.status(401).json({ message: 'You`re not Authorized' });
        }
        const getAllDeiveries = await prisma_1.default.delivery.findMany(
        // with status of PICKED_UP or IN_TRANSIT
        {
            where: {
                status: {
                    in: ["PICKED_UP", "IN_TRANSIT"],
                },
                vehicleDriver: {
                    driver: {
                        userId: (_b = req === null || req === void 0 ? void 0 : req.user) === null || _b === void 0 ? void 0 : _b.id
                    }
                }
            },
            select: {
                deliveryNumber: true,
                id: true,
                destinationWarehouse: {
                    select: {
                        name: true,
                        address: true,
                        city: true,
                        contactPhone: true,
                        latitude: true,
                        longitude: true,
                    }
                },
                originWarehouse: {
                    select: {
                        name: true,
                        address: true,
                        city: true,
                        contactPhone: true,
                        latitude: true,
                        longitude: true,
                    }
                },
                order: {
                    select: {
                        items: {
                            select: {
                                packageName: true,
                                packagePicture: true,
                                pricingMethod: true,
                                weight: true,
                                quantity: true,
                                volume: true,
                            }
                        }
                    }
                }
            }
        });
        const deliveryResult = getAllDeiveries.map((delivery) => {
            var _a, _b, _c, _d, _e, _f;
            return {
                id: delivery.id,
                deliveryNumber: delivery.deliveryNumber,
                origin: {
                    name: delivery.originWarehouse.name,
                    address: delivery.originWarehouse.address,
                    city: delivery.originWarehouse.city,
                    contactPhone: delivery.originWarehouse.contactPhone,
                    longitude: delivery.originWarehouse.longitude,
                    latitude: delivery.originWarehouse.latitude,
                },
                destination: {
                    name: (_a = delivery === null || delivery === void 0 ? void 0 : delivery.destinationWarehouse) === null || _a === void 0 ? void 0 : _a.name,
                    address: (_b = delivery === null || delivery === void 0 ? void 0 : delivery.destinationWarehouse) === null || _b === void 0 ? void 0 : _b.address,
                    city: (_c = delivery === null || delivery === void 0 ? void 0 : delivery.destinationWarehouse) === null || _c === void 0 ? void 0 : _c.city,
                    contactPhone: (_d = delivery === null || delivery === void 0 ? void 0 : delivery.destinationWarehouse) === null || _d === void 0 ? void 0 : _d.contactPhone,
                    longitude: (_e = delivery === null || delivery === void 0 ? void 0 : delivery.destinationWarehouse) === null || _e === void 0 ? void 0 : _e.longitude,
                    latitude: (_f = delivery === null || delivery === void 0 ? void 0 : delivery.destinationWarehouse) === null || _f === void 0 ? void 0 : _f.latitude,
                },
                // change quantity to string
                items: delivery.order.items.map((item) => {
                    var _a;
                    return {
                        packageName: item.packageName,
                        packagePicture: item.packagePicture ? process.env.IMAGE_URL + '/' + item.packagePicture : null,
                        pricingMethod: item.pricingMethod,
                        weight: item.weight,
                        quantity: (_a = item === null || item === void 0 ? void 0 : item.quantity) === null || _a === void 0 ? void 0 : _a.toString(),
                        volume: item.volume,
                    };
                })
            };
        });
        res.status(200).json(deliveryResult);
    }
    catch (err) {
        console.log(err);
    }
};
exports.deliveriesAssignedToDriver = deliveriesAssignedToDriver;
// get all vehiclie assigned to driver
