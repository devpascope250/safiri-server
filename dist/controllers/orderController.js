"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.averageDeliveredWithin7DaysPartnerAdmin = exports.averageDeliveredWithin7Days = exports.totalRevenueWithin7DaysPartnerAdmin = exports.totalRevenueWithin7Days = exports.totalOrdersWithin7DaysPartnerAdmin = exports.totalOrdersWithin7Days = exports.getOrderInvoice = exports.paymentOfOrder = exports.getAllIncommingOrdersWarehouse = exports.getAllOutGoingOrdersWarehouse = exports.saveDeliveryDriver = exports.changeOrderStatus = exports.deleteOrderItem = exports.deleteOrder = exports.updateItemOrder = exports.getRecentOrdersAdminPartner = exports.getRecentOrders = exports.getAllOrderItems = exports.updateOrder = exports.getOrderById = exports.createNewOrderItem = exports.createOrderMobile = exports.createNewOrder = exports.getAllPendingOrders = exports.getAllOrdersByMobileApp = exports.getMyOrders = exports.getAllOrders = void 0;
const prisma_1 = __importDefault(require("../lib/prisma"));
const zod_1 = require("zod");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const generators_1 = require("../utils/generators");
const paths_1 = require("../utils/paths");
const generateOrderCode_1 = require("../utils/generateOrderCode");
const socketService_1 = require("../sockets/socketService");
const socketNamespace_1 = require("../utils/socketNamespace");
const axios_1 = __importDefault(require("axios"));
const orderSchema = zod_1.z.object({
    deliveryType: zod_1.z.string(),
    clientId: zod_1.z.string().optional(),
    originWarehouseId: zod_1.z.string(),
    destinationWarehouseId: zod_1.z.string(),
    destinationAddress: zod_1.z.string(),
    totalAmount: zod_1.z.number().min(0).optional(),
    carrierFee: zod_1.z.number().min(0).optional(),
    partnerFee: zod_1.z.number().min(0).optional(),
    customerName: zod_1.z.string(),
    customerPhone: zod_1.z.string(),
    customerEmail: zod_1.z.string().optional(),
    scheduledTime: zod_1.z.string().optional(),
    recipientName: zod_1.z.string().optional(),
});
const createItemSchema = zod_1.z.object({
    packageName: zod_1.z.string({ message: "Package name is required" }),
    packagePicture: zod_1.z.string().optional(),
    quantity: zod_1.z.number().min(1, { message: "Quantity must be at least 1" }),
    length: zod_1.z.number().min(0).nullable().optional(),
    volume: zod_1.z.number().min(0).nullable().optional(),
    weight: zod_1.z.number().min(0).nullable().optional(),
    height: zod_1.z.number().min(0).nullable().optional(),
    width: zod_1.z.number().nullable().optional(),
    totalAmount: zod_1.z.coerce.number({ message: "Please provide required fields" }),
    batchNumber: zod_1.z.string({ message: "the batch number is required" }),
    notes: zod_1.z.string().optional(),
    packageTypeId: zod_1.z.string({ message: "the package type is required please select it" }),
    priceRuleId: zod_1.z.string({ message: "Pricing not find" }),
    pricingMethod: zod_1.z.enum(["ITEM_COUNT_BASED", "VOLUME_BASED", "WEIGHT_BASED"]),
    orderId: zod_1.z.string({ message: "order item not found" }),
});
const updateOrderSchema = zod_1.z.object({
    deliveryType: zod_1.z.string(),
    clientId: zod_1.z.string().optional(),
    originWarehouseId: zod_1.z.string(),
    destinationWarehouseId: zod_1.z.string(),
    destinationAddress: zod_1.z.string(),
    totalAmount: zod_1.z.number().min(0).optional(),
    carrierFee: zod_1.z.number().min(0).optional(),
    partnerFee: zod_1.z.number().min(0).optional(),
    customerName: zod_1.z.string(),
    customerPhone: zod_1.z.string(),
    customerEmail: zod_1.z.string().optional(),
    scheduledTime: zod_1.z.string().optional(),
    recipientName: zod_1.z.string().optional(),
});
const updateItemOrderSchema = zod_1.z.object({
    packageName: zod_1.z.string(),
    packagePicture: zod_1.z.string().optional(),
    quantity: zod_1.z.number().min(1, {
        message: "Quantity must be at least 1"
    }),
    unitPrice: zod_1.z.number().min(0, {
        message: "Unit price cannot be negative"
    }),
    length: zod_1.z.number().min(0).optional(),
    volume: zod_1.z.number().min(0).optional(),
    notes: zod_1.z.string().optional()
});
//get all orders
const getAllOrders = async (req, res) => {
    var _a, _b;
    try {
        const warehouseId = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.warehouseId;
        const role = (_b = req === null || req === void 0 ? void 0 : req.user) === null || _b === void 0 ? void 0 : _b.userType;
        const orders = await prisma_1.default.order.findMany({
            where: {
                originWarehouseId: warehouseId && role === "PARTNER_STAFF" ? warehouseId : undefined
            },
            include: {
                partner: {
                    select: {
                        id: true,
                        contactEmail: true
                    }
                },
                items: {
                    select: {
                        id: true,
                        totalAmount: true,
                        orderId: true,
                        packageName: true,
                        pricingMethod: true,
                        packagePicture: true,
                        weight: true,
                        height: true,
                        width: true,
                        quantity: true,
                        length: true,
                        volume: true,
                        notes: true,
                        priceRule: {
                            select: {
                                id: true,
                                basePrice: true,
                                minPrice: true,
                                pricePerItem: true,
                                pricePerKg: true,
                                pricePerVolume: true,
                                pricingMethod: true,
                            }
                        }
                    }
                },
                originWarehouse: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                destinationWarehouse: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            },
        });
        const newOrder = orders.map((order) => {
            var _a, _b, _c, _d;
            return {
                id: order.id,
                customerName: order.customerName,
                customerPhone: order.customerPhone,
                deliveryType: order.deliveryType,
                totalAmount: order.totalAmount,
                originWarehouseId: order.originWarehouseId,
                destinationWarehouseId: order.destinationWarehouseId,
                destinationAddress: order.destinationAddress,
                originWarehouse: ((_a = order.originWarehouse) === null || _a === void 0 ? void 0 : _a.name) || "N/A",
                destinationWarehouse: ((_b = order.destinationWarehouse) === null || _b === void 0 ? void 0 : _b.name) || "N/A",
                status: order.status,
                paymentStatus: order.paymentStatus,
                scheduledTime: order.scheduledTime,
                createdAt: order.createdAt,
                partner: {
                    id: ((_c = order.partner) === null || _c === void 0 ? void 0 : _c.id) || "N/A",
                    contactEmail: ((_d = order.partner) === null || _d === void 0 ? void 0 : _d.contactEmail) || "N/A"
                },
                orderItems: order.items.map(item => {
                    var _a;
                    return ({
                        id: item.id,
                        orderId: item.orderId,
                        packageName: item.packageName,
                        packagePicture: item.packagePicture ? `${process.env.BACKEND_URL}/images/${item.packagePicture}` : null,
                        quantity: item.quantity,
                        length: item.length,
                        volume: item.volume,
                        notes: item.notes,
                        totalAmount: item.totalAmount,
                        pricingMethod: ((_a = item.priceRule) === null || _a === void 0 ? void 0 : _a.pricingMethod) || "N/A",
                        priceRule: item === null || item === void 0 ? void 0 : item.priceRule,
                        weight: item.weight,
                        width: item.width,
                        height: item.height,
                    });
                }),
            };
        });
        res.status(200).json(newOrder);
    }
    catch (error) {
        res.status(500).json({ message: "Error getting orders" });
    }
};
exports.getAllOrders = getAllOrders;
// get my orders
const getMyOrders = async (req, res) => {
    var _a, _b, _c, _d;
    const warehouseId = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.warehouseId;
    const role = (_b = req === null || req === void 0 ? void 0 : req.user) === null || _b === void 0 ? void 0 : _b.userType;
    try {
        const orders = await prisma_1.default.order.findMany({
            where: {
                partnerId: (_d = (_c = req === null || req === void 0 ? void 0 : req.user) === null || _c === void 0 ? void 0 : _c.partner) === null || _d === void 0 ? void 0 : _d.id,
                originWarehouseId: warehouseId && role === "PARTNER_STAFF" ? warehouseId : undefined
            },
            include: {
                partner: {
                    select: {
                        id: true,
                        contactEmail: true
                    }
                },
                items: {
                    select: {
                        id: true,
                        totalAmount: true,
                        orderId: true,
                        packageName: true,
                        pricingMethod: true,
                        packagePicture: true,
                        height: true,
                        weight: true,
                        width: true,
                        quantity: true,
                        length: true,
                        volume: true,
                        notes: true,
                        priceRule: {
                            select: {
                                id: true,
                                basePrice: true,
                                minPrice: true,
                                pricePerItem: true,
                                pricePerKg: true,
                                pricePerVolume: true,
                                pricingMethod: true,
                            }
                        }
                    }
                },
                originWarehouse: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                destinationWarehouse: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            },
        });
        const newOrder = orders.map((order) => {
            var _a, _b, _c, _d;
            return {
                id: order.id,
                customerName: order.customerName,
                customerPhone: order.customerPhone,
                recipientName: order.recipientName,
                deliveryType: order.deliveryType,
                totalAmount: order.totalAmount,
                originWarehouseId: order.originWarehouseId,
                destinationWarehouseId: order.destinationWarehouseId,
                destinationAddress: order.destinationAddress,
                originWarehouse: ((_a = order.originWarehouse) === null || _a === void 0 ? void 0 : _a.name) || "N/A",
                destinationWarehouse: ((_b = order.destinationWarehouse) === null || _b === void 0 ? void 0 : _b.name) || "N/A",
                status: order.status,
                paymentStatus: order.paymentStatus,
                scheduledTime: order.scheduledTime,
                createdAt: order.createdAt,
                partner: {
                    id: ((_c = order.partner) === null || _c === void 0 ? void 0 : _c.id) || "N/A",
                    contactEmail: ((_d = order.partner) === null || _d === void 0 ? void 0 : _d.contactEmail) || "N/A"
                },
                orderItems: order.items.map(item => ({
                    id: item.id,
                    orderId: item.orderId,
                    packageName: item.packageName,
                    pricingMethod: item.pricingMethod,
                    packagePicture: item.packagePicture ? `${process.env.BACKEND_URL}/images/${item.packagePicture}` : null,
                    width: item.width,
                    height: item.height,
                    weight: item.weight,
                    quantity: item.quantity,
                    length: item.length,
                    volume: item.volume,
                    notes: item.notes,
                    totalAmount: item.totalAmount,
                    priceRule: item.priceRule,
                })),
            };
        });
        res.status(200).json(newOrder);
    }
    catch (error) {
        res.status(500).json({ message: "Error getting orders" });
    }
};
exports.getMyOrders = getMyOrders;
// get all orders by mobile
const getAllOrdersByMobileApp = async (req, res) => {
    var _a;
    const clientId = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.id;
    if (!clientId) {
        return res.status(401).json({ message: "Unauthorized" });
    }
    try {
        const orders = await prisma_1.default.order.findMany({
            where: {
                clientId: clientId
            },
            orderBy: {
                createdAt: "desc",
            },
            take: 15,
            select: {
                id: true,
                orderCode: true,
                qrCode: true,
                deliveryType: true,
                clientId: true,
                destinationAddress: true,
                recipientName: true,
                recipientPhone: true,
                status: true,
                createdAt: true,
                totalAmount: true,
                destinationWarehouse: {
                    select: {
                        id: true,
                        name: true,
                        latitude: true,
                        longitude: true
                    }
                },
                originWarehouse: {
                    select: {
                        id: true,
                        name: true,
                        latitude: true,
                        longitude: true
                    }
                },
                partner: {
                    select: {
                        id: true,
                        contactEmail: true,
                        name: true,
                        contactPhone: true,
                        logoUrl: true
                    }
                },
                items: {
                    select: {
                        id: true,
                        totalAmount: true,
                        packageName: true,
                        pricingMethod: true,
                        packagePicture: true,
                        quantity: true,
                        weight: true,
                        volume: true,
                        notes: true
                    }
                }
            },
        });
        res.status(200).json(orders);
    }
    catch (error) {
        console.error("Error fetching orders:", error);
        res.status(500).json({ message: "Error fetching orders" });
    }
};
exports.getAllOrdersByMobileApp = getAllOrdersByMobileApp;
//  get all pending Orders
const getAllPendingOrders = async (req, res) => {
    var _a, _b, _c, _d;
    const partnerId = (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id;
    const warehouseId = (_c = req === null || req === void 0 ? void 0 : req.user) === null || _c === void 0 ? void 0 : _c.warehouseId;
    const role = (_d = req === null || req === void 0 ? void 0 : req.user) === null || _d === void 0 ? void 0 : _d.userType;
    try {
        const orders = await prisma_1.default.order.findMany({
            where: {
                partnerId: partnerId,
                status: "PENDING",
                paymentStatus: "PAID",
                originWarehouseId: warehouseId && role === "PARTNER_STAFF" ? warehouseId : undefined
            },
            include: {
                partner: {
                    select: {
                        id: true,
                        contactEmail: true
                    }
                },
                items: true,
                originWarehouse: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                destinationWarehouse: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            },
        });
        const newOrder = orders.map((order) => {
            var _a, _b, _c, _d;
            return {
                id: order.id,
                orderNumber: order.qrCode,
                customerName: order.customerName,
                customerPhone: order.customerPhone,
                recipientName: order.recipientName,
                deliveryType: order.deliveryType,
                totalAmount: order.totalAmount,
                originWarehouseId: order.originWarehouseId,
                destinationWarehouseId: order.destinationWarehouseId,
                destinationAddress: order.destinationAddress,
                originWarehouseName: ((_a = order.originWarehouse) === null || _a === void 0 ? void 0 : _a.name) || "N/A",
                destinationWarehouseName: ((_b = order.destinationWarehouse) === null || _b === void 0 ? void 0 : _b.name) || "N/A",
                status: order.status,
                paymentStatus: order.paymentStatus,
                scheduledTime: order.scheduledTime,
                createdAt: order.createdAt,
                partner: {
                    id: ((_c = order.partner) === null || _c === void 0 ? void 0 : _c.id) || "N/A",
                    contactEmail: ((_d = order.partner) === null || _d === void 0 ? void 0 : _d.contactEmail) || "N/A"
                }
            };
        });
        res.status(200).json(newOrder);
    }
    catch (err) {
        console.log(err);
    }
};
exports.getAllPendingOrders = getAllPendingOrders;
const createNewOrder = async (req, res) => {
    var _a, _b;
    const { qrCode } = (0, generators_1.generateOrderIdentifiers)();
    const partnerId = (_b = (_a = req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id;
    if (!partnerId) {
        return res.status(400).json({ message: "Partner ID is required" });
    }
    /// create new order
    try {
        const { deliveryType, clientId, originWarehouseId, destinationWarehouseId, destinationAddress, totalAmount, carrierFee, partnerFee, customerName, customerPhone, customerEmail, recipientName, scheduledTime } = orderSchema.parse(req.body);
        // Ensure deliveryType is of type DeliveryType
        const deliveryTypeValue = deliveryType;
        await prisma_1.default.$transaction(async (tx) => {
            const orderCode = await (0, generateOrderCode_1.generateOrderCode)(tx);
            const order = await tx.order.create({
                data: {
                    qrCode: qrCode,
                    orderCode: orderCode,
                    deliveryType: deliveryTypeValue,
                    clientId,
                    partnerId: partnerId,
                    originWarehouseId,
                    destinationWarehouseId,
                    destinationAddress,
                    totalAmount: totalAmount !== null && totalAmount !== void 0 ? totalAmount : 0,
                    carrierFee,
                    partnerFee,
                    customerName,
                    customerPhone,
                    customerEmail,
                    recipientName,
                    scheduledTime,
                },
            });
            // create an invoice
            const invoice = await tx.invoice.create({
                data: {
                    orderId: order.id,
                    partnerId: partnerId,
                    dueDate: new Date(),
                    amount: 0, //
                }
            });
            res.status(201).json({ id: order.id });
        });
    }
    catch (error) {
        console.log(error);
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({
                error: "Validation failed",
                details: error.errors.map(e => ({
                    path: e.path.join('.'),
                    message: e.message
                }))
            });
        }
        res.status(500).json({ error: "Internal server error" });
    }
};
exports.createNewOrder = createNewOrder;
// create new order for mobile app
const createOrderMobile = async (req, res) => {
    var _a, _b;
    const { qrCode } = (0, generators_1.generateOrderIdentifiers)();
    const { batchNumber } = (0, generators_1.generateOrderIdentifiers)();
    const files = req.files;
    const packagePicture = (_a = files === null || files === void 0 ? void 0 : files.packagePicture) === null || _a === void 0 ? void 0 : _a[0];
    try {
        const { packageName, recipientName, recipientPhone, description, pricingMethod, priceRuleId, originWarehouseId, destinationWarehouseId, partnerId, packageTypeId } = req.body;
        // get details
        const user = await prisma_1.default.user.findUnique({
            where: {
                id: (_b = req === null || req === void 0 ? void 0 : req.user) === null || _b === void 0 ? void 0 : _b.id
            },
            select: {
                lastName: true,
                firstName: true,
                phone: true
            }
        });
        if (!user) {
            (0, paths_1.cleanupUploadedFiles)(files);
            return res.status(404).json({ message: 'user Account not existed' });
        }
        const rule = await prisma_1.default.priceRule.findUnique({
            where: { id: priceRuleId }
        });
        if (!rule) {
            (0, paths_1.cleanupUploadedFiles)(files);
            return res.status(404).json({ message: 'Price rule not found' });
        }
        // Parse and validate numeric inputs
        const basePrice = Number(rule.basePrice) || 0;
        const pricePerItem = Number(rule.pricePerItem) || 0;
        const volumeCharge = Number(rule.pricePerVolume) || 0;
        const weightCharge = Number(rule === null || rule === void 0 ? void 0 : rule.pricePerKg) || 0;
        const minPrice = Number(rule.minPrice) || 0;
        const quantityNum = Number(req.body.quantity) || 1;
        const weight = req.body.weight ? Number(req.body.weight) : 0;
        const height = req.body.height ? Number(req.body.height) : 0;
        const length = req.body.length ? Number(req.body.length) : 0;
        const width = req.body.width ? Number(req.body.width) : 0;
        const quantity = req.body.quantity ? Number(req.body.quantity) : 0;
        const volume = length * height * width;
        // Calculate total amount based on pricing method
        let totalAmount = basePrice;
        switch (pricingMethod) {
            case "ITEM_COUNT_BASED":
                totalAmount += pricePerItem * quantityNum;
                break;
            case "VOLUME_BASED":
                totalAmount += (volume * volumeCharge) + (weight * weightCharge);
                break;
            case "WEIGHT_BASED":
                totalAmount += weight * weightCharge;
                break;
            default:
                throw new Error("Unsupported pricing method");
        }
        // Apply minimum price if specified
        if (minPrice > 0 && totalAmount < minPrice) {
            totalAmount = minPrice;
        }
        let orderId = '';
        let orderCodes = '';
        let staff_user_id = '';
        await prisma_1.default.$transaction(async (tx) => {
            var _a, _b, _c, _d;
            const orderCode = await (0, generateOrderCode_1.generateOrderCode)(tx);
            const order = await tx.order.create({
                data: {
                    customerName: (user === null || user === void 0 ? void 0 : user.firstName) + " " + (user === null || user === void 0 ? void 0 : user.lastName),
                    customerPhone: user === null || user === void 0 ? void 0 : user.phone,
                    orderCode: orderCode,
                    qrCode: qrCode,
                    clientId: (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.id) !== null && _b !== void 0 ? _b : '',
                    originWarehouseId: originWarehouseId,
                    destinationWarehouseId,
                    partnerId,
                    paymentStatus: "PENDING",
                    recipientName,
                    recipientPhone,
                    scheduledTime: new Date(),
                    totalAmount: totalAmount,
                    items: {
                        create: {
                            packageName,
                            notes: description,
                            pricingMethod,
                            weight: weight > 0 ? weight : null,
                            height: height > 0 ? height : null,
                            length: length > 0 ? length : null,
                            width: width > 0 ? width : null,
                            volume: volume > 0 ? volume : null,
                            quantity: quantity > 0 ? quantity : null,
                            priceRuleId,
                            packageTypeId,
                            batchNumber,
                            packagePicture: (_c = packagePicture === null || packagePicture === void 0 ? void 0 : packagePicture.filename) !== null && _c !== void 0 ? _c : "",
                            totalAmount
                        }
                    }
                }
            });
            orderId = order.id;
            orderCodes = order.orderCode;
            const get_staff = await tx.user.findFirst({
                where: {
                    warehouseId: order.originWarehouseId
                },
                select: {
                    id: true
                }
            });
            staff_user_id = (_d = get_staff === null || get_staff === void 0 ? void 0 : get_staff.id) !== null && _d !== void 0 ? _d : '';
        });
        const emitedwell = (0, socketService_1.getIO)().of('/web').to(`user_${staff_user_id.toString()}`).emit(socketNamespace_1.socketNamespace.UPDATE_STAFF_OUTGOING_ORDER, { refresh_order: true });
        if (emitedwell) {
            console.log('Order created successfully', orderId, orderCodes, totalAmount);
        }
        else {
            console.log('Order not emitted successfull');
        }
        res.status(200).json({ message: 'Order created successfully', orderId: orderId, orderCode: orderCodes, totalAmount: totalAmount });
    }
    catch (error) {
        (0, paths_1.cleanupUploadedFiles)(files);
        console.log(error);
        res.status(500).json({ message: 'There is Server error Please try again' });
    }
};
exports.createOrderMobile = createOrderMobile;
const createNewOrderItem = async (req, res) => {
    var _a, _b;
    const { batchNumber } = (0, generators_1.generateOrderIdentifiers)();
    const { packageName, quantity, priceRuleId, pricingMethod, notes } = req === null || req === void 0 ? void 0 : req.body;
    const files = req.files;
    const packagePicture = (_a = files === null || files === void 0 ? void 0 : files.packagePicture) === null || _a === void 0 ? void 0 : _a[0];
    try {
        const rule = await prisma_1.default.priceRule.findUnique({
            where: { id: priceRuleId }
        });
        if (!rule) {
            (0, paths_1.cleanupUploadedFiles)(files);
            return res.status(404).json({ message: 'Price rule not found' });
        }
        // Check if order already delivered
        const getExistedDelivery = await prisma_1.default.delivery.findFirst({
            where: { orderId: req.params.orderId }
        });
        if (getExistedDelivery) {
            (0, paths_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ message: 'Cannot add item to already delivered order' });
        }
        // Parse and validate numeric inputs
        const basePrice = Number(rule.basePrice) || 0;
        const pricePerItem = Number(rule.pricePerItem) || 0;
        const volumeCharge = Number(rule.pricePerVolume) || 0;
        const weightCharge = Number(rule === null || rule === void 0 ? void 0 : rule.pricePerKg) || 0;
        const minPrice = Number(rule.minPrice) || 0;
        const quantityNum = Number(quantity) || 1;
        const weight = req.body.weight ? Number(req.body.weight) : 0;
        const height = req.body.height ? Number(req.body.height) : 0;
        const length = req.body.length ? Number(req.body.length) : 0;
        const width = req.body.width ? Number(req.body.width) : 0;
        const volume = length * height * width;
        // Calculate total amount based on pricing method
        let totalAmount = basePrice;
        switch (pricingMethod) {
            case "ITEM_COUNT_BASED":
                totalAmount += pricePerItem * quantityNum;
                break;
            case "VOLUME_BASED":
                totalAmount += (volume * volumeCharge) + (weight * weightCharge);
                break;
            case "WEIGHT_BASED":
                totalAmount += weight * weightCharge;
                break;
            default:
                throw new Error("Unsupported pricing method");
        }
        // Apply minimum price if specified
        if (minPrice > 0 && totalAmount < minPrice) {
            totalAmount = minPrice;
        }
        // Prepare data for order item creation
        const orderItemData = {
            packageName,
            quantity: quantityNum,
            batchNumber,
            notes,
            weight: weight > 0 ? weight : null,
            height: height > 0 ? height : null,
            length: length > 0 ? length : null,
            width: width > 0 ? width : null,
            volume: volume > 0 ? volume : null,
            totalAmount,
            packagePicture: (packagePicture === null || packagePicture === void 0 ? void 0 : packagePicture.filename) || "",
            packageTypeId: req.body.packageTypeId,
            priceRuleId,
            pricingMethod: pricingMethod, // Add type assertion here
            orderId: req.params.orderId
        };
        // Validate with Zod schema
        const validatedData = createItemSchema.parse(orderItemData);
        await prisma_1.default.$transaction(async (tx) => {
            // Create the new order item
            await tx.orderItem.create({
                data: Object.assign(Object.assign({}, validatedData), { orderId: req.params.orderId })
            });
            // Calculate new order total
            const items = await tx.orderItem.findMany({
                where: { orderId: req.params.orderId }
            });
            const newTotalAmount = items.reduce((acc, item) => { var _a; return acc + (((_a = item.totalAmount) === null || _a === void 0 ? void 0 : _a.toNumber()) || 0); }, 0);
            // Update order total
            await tx.order.update({
                where: { id: req.params.orderId },
                data: { totalAmount: newTotalAmount }
            });
            // Update invoice amount
            await tx.invoice.update({
                where: { orderId: req.params.orderId },
                data: { amount: newTotalAmount }
            });
        });
        res.status(201).json({ message: 'Order item created successfully' });
    }
    catch (error) {
        (0, paths_1.cleanupUploadedFiles)(files);
        console.error(error);
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ message: (_b = error === null || error === void 0 ? void 0 : error.errors[0]) === null || _b === void 0 ? void 0 : _b.message });
        }
        res.status(500).json({
            error: 'Internal server error',
            message: error instanceof Error ? error.message : 'Unknown error'
        });
    }
};
exports.createNewOrderItem = createNewOrderItem;
const getOrderById = async (req, res) => {
    try {
        const { id } = req.params;
        const order = await prisma_1.default.order.findUnique({
            where: {
                id: id,
            },
            include: {
                partner: true,
                items: true
            },
        });
        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }
    }
    catch (err) {
        console.log(err);
        res.status(500).json({ message: 'Internal server error' });
    }
};
exports.getOrderById = getOrderById;
const updateOrder = async (req, res) => {
    try {
        const { id } = req.params;
        // check if existed in delivery
        const getExistedDelivery = await prisma_1.default.delivery.findFirst({
            where: {
                orderId: id
            }
        });
        if (getExistedDelivery)
            return res.status(400).json({ message: 'You can not Edit Order Already Delivered' });
        const { deliveryType, clientId, originWarehouseId, destinationWarehouseId, destinationAddress, totalAmount, carrierFee, partnerFee, customerName, customerPhone, customerEmail, scheduledTime, recipientName } = updateOrderSchema.parse(req.body);
        const deliveryTypeValue = deliveryType;
        const order = await prisma_1.default.order.update({
            where: {
                id: id,
            },
            data: {
                deliveryType: deliveryTypeValue,
                clientId,
                originWarehouseId,
                destinationWarehouseId,
                destinationAddress,
                totalAmount,
                carrierFee,
                partnerFee,
                customerName,
                customerPhone,
                customerEmail,
                recipientName,
                scheduledTime,
            }
        });
        res.status(200).json(order);
    }
    catch (error) {
        res.status(500).json({ message: "Error updating order" });
    }
};
exports.updateOrder = updateOrder;
// get all order items
const getAllOrderItems = async (req, res) => {
    try {
        const { orderId } = req.params;
        const orderItems = await prisma_1.default.orderItem.findMany({
            where: {
                orderId: orderId,
            },
            select: {
                id: true,
                totalAmount: true,
                orderId: true,
                packageName: true,
                pricingMethod: true,
                packagePicture: true,
                weight: true,
                width: true,
                quantity: true,
                length: true,
                volume: true,
                notes: true,
                priceRule: {
                    select: {
                        id: true,
                        basePrice: true,
                        minPrice: true,
                        pricePerItem: true,
                        pricePerKg: true,
                        pricePerVolume: true,
                        pricingMethod: true,
                    }
                }
            }
        });
        // add base_url on image
        const nowOrderItems = orderItems.map((item) => {
            return {
                id: item.id,
                orderId: item.orderId,
                totalAmount: item.totalAmount,
                packageName: item.packageName,
                pricingMethod: item.pricingMethod,
                packagePicture: item.packagePicture ? `${process.env.BACKEND_URL}/images/${item.packagePicture}` : null,
                weight: item.weight,
                width: item.width,
                quantity: item.quantity,
                length: item.length,
                volume: item.volume,
                notes: item.notes,
                priceRule: item.priceRule
            };
        });
        res.status(200).json(nowOrderItems);
    }
    catch (error) {
        res.status(500).json({ message: "Error getting order items" });
    }
};
exports.getAllOrderItems = getAllOrderItems;
const getRecentOrders = async (req, res) => {
    var _a, _b, _c;
    try {
        const orders = await prisma_1.default.order.findMany({
            where: {
                partnerId: (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id,
                originWarehouseId: (_c = req === null || req === void 0 ? void 0 : req.user) === null || _c === void 0 ? void 0 : _c.warehouseId
            },
            orderBy: {
                createdAt: 'desc'
            },
            take: 6,
            include: {
                partner: {
                    select: {
                        id: true,
                        contactEmail: true,
                        name: true
                    }
                },
                items: {
                    select: {
                        id: true,
                        totalAmount: true,
                        orderId: true,
                        packageName: true,
                        pricingMethod: true,
                        packagePicture: true,
                        weight: true,
                        width: true,
                        quantity: true,
                        length: true,
                        volume: true,
                        notes: true,
                        priceRule: {
                            select: {
                                id: true,
                                basePrice: true,
                                minPrice: true,
                                pricePerItem: true,
                                pricePerKg: true,
                                pricePerVolume: true,
                                pricingMethod: true,
                            }
                        }
                    }
                },
                originWarehouse: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                destinationWarehouse: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            },
        });
        const newOrder = orders.map((order) => {
            var _a, _b, _c, _d, _e;
            return {
                id: order.id,
                qrCode: order.qrCode,
                orderCode: order.orderCode,
                customerName: order.customerName,
                customerPhone: order.customerPhone,
                recipientName: order.recipientName,
                deliveryType: order.deliveryType,
                totalAmount: order.totalAmount,
                originWarehouseId: order.originWarehouseId,
                destinationWarehouseId: order.destinationWarehouseId,
                destinationAddress: order.destinationAddress,
                originWarehouseName: ((_a = order.originWarehouse) === null || _a === void 0 ? void 0 : _a.name) || "N/A",
                destinationWarehouseName: ((_b = order.destinationWarehouse) === null || _b === void 0 ? void 0 : _b.name) || "N/A",
                status: order.status,
                paymentStatus: order.paymentStatus,
                scheduledTime: order.scheduledTime,
                createdAt: order.createdAt,
                partner: {
                    id: ((_c = order.partner) === null || _c === void 0 ? void 0 : _c.id) || "N/A",
                    contactEmail: ((_d = order.partner) === null || _d === void 0 ? void 0 : _d.contactEmail) || "N/A",
                    name: ((_e = order.partner) === null || _e === void 0 ? void 0 : _e.name) || "N/A",
                },
                orderItems: order.items.map(item => ({
                    id: item.id,
                    orderId: item.orderId,
                    packageName: item.packageName,
                    packagePicture: item.packagePicture ? `${process.env.BACKEND_URL}/images/${item.packagePicture}` : null,
                    quantity: item.quantity,
                    length: item.length,
                    volume: item.volume,
                    notes: item.notes,
                    priceRule: item.priceRule,
                    pricingMethod: item.pricingMethod,
                    totalAmount: item.totalAmount,
                    weight: item.weight,
                    width: item.width,
                })),
            };
        });
        res.status(200).json(newOrder);
    }
    catch (error) {
        console.log(error);
        res.status(500).json({ message: "Error getting orders" });
    }
};
exports.getRecentOrders = getRecentOrders;
// recent order by admin partner
const getRecentOrdersAdminPartner = async (req, res) => {
    var _a, _b;
    try {
        const orders = await prisma_1.default.order.findMany({
            where: {
                partnerId: (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id,
            },
            orderBy: {
                createdAt: 'desc'
            },
            take: 6,
            include: {
                partner: {
                    select: {
                        id: true,
                        contactEmail: true,
                        name: true
                    }
                },
                items: {
                    select: {
                        id: true,
                        totalAmount: true,
                        orderId: true,
                        packageName: true,
                        pricingMethod: true,
                        packagePicture: true,
                        weight: true,
                        width: true,
                        quantity: true,
                        length: true,
                        volume: true,
                        notes: true,
                        priceRule: {
                            select: {
                                id: true,
                                basePrice: true,
                                minPrice: true,
                                pricePerItem: true,
                                pricePerKg: true,
                                pricePerVolume: true,
                                pricingMethod: true,
                            }
                        }
                    }
                },
                originWarehouse: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                destinationWarehouse: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            },
        });
        const newOrder = orders.map((order) => {
            var _a, _b, _c, _d, _e;
            return {
                id: order.id,
                qrCode: order.qrCode,
                orderCode: order.orderCode,
                customerName: order.customerName,
                customerPhone: order.customerPhone,
                recipientName: order.recipientName,
                deliveryType: order.deliveryType,
                totalAmount: order.totalAmount,
                originWarehouseId: order.originWarehouseId,
                destinationWarehouseId: order.destinationWarehouseId,
                destinationAddress: order.destinationAddress,
                originWarehouseName: ((_a = order.originWarehouse) === null || _a === void 0 ? void 0 : _a.name) || "N/A",
                destinationWarehouseName: ((_b = order.destinationWarehouse) === null || _b === void 0 ? void 0 : _b.name) || "N/A",
                status: order.status,
                paymentStatus: order.paymentStatus,
                scheduledTime: order.scheduledTime,
                createdAt: order.createdAt,
                partner: {
                    id: ((_c = order.partner) === null || _c === void 0 ? void 0 : _c.id) || "N/A",
                    contactEmail: ((_d = order.partner) === null || _d === void 0 ? void 0 : _d.contactEmail) || "N/A",
                    name: ((_e = order.partner) === null || _e === void 0 ? void 0 : _e.name) || "N/A",
                },
                orderItems: order.items.map(item => ({
                    id: item.id,
                    orderId: item.orderId,
                    packageName: item.packageName,
                    packagePicture: item.packagePicture ? `${process.env.BACKEND_URL}/images/${item.packagePicture}` : null,
                    quantity: item.quantity,
                    length: item.length,
                    volume: item.volume,
                    notes: item.notes,
                    priceRule: item.priceRule,
                    pricingMethod: item.pricingMethod,
                    totalAmount: item.totalAmount,
                    weight: item.weight,
                    width: item.width,
                })),
            };
        });
        res.status(200).json(newOrder);
    }
    catch (error) {
        console.log(error);
        res.status(500).json({ message: "Error getting orders" });
    }
};
exports.getRecentOrdersAdminPartner = getRecentOrdersAdminPartner;
const updateItemOrder = async (req, res) => {
    try {
        const { id } = req.params;
        const { packageName, packagePicture, quantity, length, volume, notes } = updateItemOrderSchema.parse(req.body);
        const order = await prisma_1.default.orderItem.update({
            where: {
                id: id,
            },
            data: {
                packageName,
                packagePicture,
                quantity,
                length,
                volume,
                notes,
            }
        });
        res.status(200).json(order);
    }
    catch (error) {
        res.status(500).json({ message: "Error updating order" });
    }
};
exports.updateItemOrder = updateItemOrder;
const deleteOrder = async (req, res) => {
    try {
        const { id } = req.params;
        // check if existed in delivery
        const getExistedDelivery = await prisma_1.default.delivery.findFirst({
            where: {
                orderId: id
            }
        });
        if (getExistedDelivery)
            return res.status(400).json({ message: 'You can not Delete Order Already Delivered' });
        const order = await prisma_1.default.$transaction([
            prisma_1.default.orderItem.deleteMany({ where: { orderId: id } }),
            prisma_1.default.order.delete({ where: { id: id } }),
        ]);
        res.status(200).json(order);
    }
    catch (error) {
        res.status(500).json({ message: "Error deleting order" });
    }
};
exports.deleteOrder = deleteOrder;
const deleteOrderItem = async (req, res) => {
    try {
        const { id } = req.params;
        // check if existed in delivery
        const getExistedDelivery = await prisma_1.default.delivery.findFirst({
            include: {
                order: {
                    include: {
                        items: {
                            where: {
                                id: id
                            }
                        }
                    }
                }
            }
        });
        if (getExistedDelivery)
            return res.status(400).json({ message: 'You can not Delete Item of Order Already Delivered' });
        const getOrderItem = await prisma_1.default.orderItem.findUnique({
            where: {
                id: id
            }
        });
        if (!getOrderItem) {
            return res.status(500).json({ message: 'order item not exist' });
        }
        // delete image if exist
        if (getOrderItem.packagePicture) {
            const imagePath = path_1.default.join(__dirname, '..', '..', '..', 'uploads', getOrderItem.packagePicture);
            fs_1.default.unlinkSync(imagePath);
        }
        await prisma_1.default.$transaction(async (tx) => {
            await tx.orderItem.delete({
                where: {
                    id: id,
                },
            });
            // get all unitprice from items
            const allItem = await tx.orderItem.findMany({
                where: {
                    orderId: getOrderItem.orderId,
                }
            });
            const newTotalAmount = allItem.reduce((acc, item) => acc + ((item === null || item === void 0 ? void 0 : item.totalAmount) ? item.totalAmount.toNumber() : 0), 0);
            await tx.order.update({
                where: {
                    id: getOrderItem.orderId,
                },
                data: {
                    totalAmount: newTotalAmount
                }
            });
            // update invoice
            await tx.invoice.update({
                where: {
                    orderId: getOrderItem.orderId,
                },
                data: {
                    amount: newTotalAmount,
                }
            });
        });
        res.status(200).json({ message: 'success' });
    }
    catch (error) {
        res.status(500).json({ message: "Error deleting order item" });
    }
};
exports.deleteOrderItem = deleteOrderItem;
const changeOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        // check if existed in delivery
        const getExistedDelivery = await prisma_1.default.delivery.findFirst({
            where: {
                orderId: id
            }
        });
        if (getExistedDelivery)
            return res.status(400).json({ message: 'You can not Edit the status of Order Already Delivered' });
        const order = await prisma_1.default.order.update({
            where: {
                id: id,
            },
            data: {
                status,
            }
        });
        (0, socketService_1.getIO)().of('/mobile')
            .to(`user_${order.clientId}`) // Only this user's room
            .emit(socketNamespace_1.socketNamespace.UPDATED_CLIENT_ORDER, {
            orderId: order.id,
            status: order.status
        });
        res.status(200).json(order);
    }
    catch (error) {
        res.status(500).json({ message: "Error updating order" });
    }
};
exports.changeOrderStatus = changeOrderStatus;
// change order to dlivery
const saveDeliveryDriver = async (req, res) => {
    try {
        const { driverId, vehicleId, deliveryIds } = req.body;
        if (!driverId || !vehicleId || !deliveryIds) {
            return res.status(500).json({ message: 'Please fill all fields' });
        }
        // get vehicleDriver id
        const getVehicleDriveId = await prisma_1.default.vehicleDriver.findUnique({
            where: {
                vehicleId_driverId: {
                    vehicleId: vehicleId,
                    driverId: driverId
                }
            }
        });
        if (!getVehicleDriveId) {
            return res.status(500).json({ message: 'Vehicle driver not exist' });
        }
        if (!deliveryIds) {
            return res.status(500).json({ message: 'Please select delivery' });
        }
        // check if orders is array
        if (Array.isArray(deliveryIds)) {
            // insert many orders to delivery
            await prisma_1.default.$transaction(async (tx) => {
                for (const deliveryId of deliveryIds) {
                    const order = await tx.order.findUnique({
                        where: { id: deliveryId },
                        select: { destinationWarehouseId: true, originWarehouseId: true }
                    });
                    if (order) {
                        const { deliveryQrCode } = (0, generators_1.generateOrderIdentifiers)();
                        // Generate unique delivery number for each delivery
                        const deliveryNumber = `DLV-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
                        await tx.delivery.create({
                            data: {
                                orderId: deliveryId,
                                vehicleDriverId: getVehicleDriveId.id,
                                status: 'PICKED_UP',
                                deliveryNumber: deliveryNumber,
                                originWarehouseId: order.originWarehouseId,
                                destinationWarehouseId: order.destinationWarehouseId,
                                qrCode: deliveryQrCode,
                            }
                        });
                        // await update order status to delivery
                        await tx.order.update({
                            where: { id: deliveryId },
                            data: { status: 'DISPATCHED' }
                        });
                    }
                }
            });
            res.status(200).json({ message: 'Delivery saved' });
        }
    }
    catch (err) {
        console.log(err);
        res.status(500).json({ message: 'Error saving delivery' });
    }
};
exports.saveDeliveryDriver = saveDeliveryDriver;
// staff work get all orders from our warehouse
const getAllOutGoingOrdersWarehouse = async (req, res) => {
    var _a, _b, _c;
    try {
        const orders = await prisma_1.default.order.findMany({
            where: {
                partnerId: (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id,
                originWarehouseId: (_c = req === null || req === void 0 ? void 0 : req.user) === null || _c === void 0 ? void 0 : _c.warehouseId
            },
            orderBy: {
                createdAt: 'desc'
            },
            include: {
                partner: {
                    select: {
                        id: true,
                        contactEmail: true,
                        name: true
                    }
                },
                items: {
                    select: {
                        id: true,
                        totalAmount: true,
                        orderId: true,
                        packageName: true,
                        pricingMethod: true,
                        packagePicture: true,
                        weight: true,
                        width: true,
                        quantity: true,
                        length: true,
                        volume: true,
                        notes: true,
                        priceRule: {
                            select: {
                                id: true,
                                basePrice: true,
                                minPrice: true,
                                pricePerItem: true,
                                pricePerKg: true,
                                pricePerVolume: true,
                                pricingMethod: true,
                            }
                        }
                    }
                },
                originWarehouse: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                destinationWarehouse: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            },
        });
        const newOrder = orders.map((order) => {
            var _a, _b, _c, _d, _e;
            return {
                id: order.id,
                qrCode: order.qrCode,
                orderCode: order.orderCode,
                customerName: order.customerName,
                customerPhone: order.customerPhone,
                recipientName: order.recipientName,
                deliveryType: order.deliveryType,
                totalAmount: order.totalAmount,
                originWarehouseId: order.originWarehouseId,
                destinationWarehouseId: order.destinationWarehouseId,
                destinationAddress: order.destinationAddress,
                originWarehouseName: ((_a = order.originWarehouse) === null || _a === void 0 ? void 0 : _a.name) || "N/A",
                destinationWarehouseName: ((_b = order.destinationWarehouse) === null || _b === void 0 ? void 0 : _b.name) || "N/A",
                status: order.status,
                paymentStatus: order.paymentStatus,
                scheduledTime: order.scheduledTime,
                createdAt: order.createdAt,
                partner: {
                    id: ((_c = order.partner) === null || _c === void 0 ? void 0 : _c.id) || "N/A",
                    contactEmail: ((_d = order.partner) === null || _d === void 0 ? void 0 : _d.contactEmail) || "N/A",
                    name: ((_e = order.partner) === null || _e === void 0 ? void 0 : _e.name) || "N/A",
                },
                orderItems: order.items.map(item => ({
                    id: item.id,
                    orderId: item.orderId,
                    packageName: item.packageName,
                    packagePicture: item.packagePicture ? `${process.env.BACKEND_URL}/images/${item.packagePicture}` : null,
                    quantity: item.quantity,
                    length: item.length,
                    volume: item.volume,
                    notes: item.notes,
                    priceRule: item.priceRule,
                    pricingMethod: item.pricingMethod,
                    totalAmount: item.totalAmount,
                    weight: item.weight,
                    width: item.width,
                })),
            };
        });
        res.status(200).json(newOrder);
    }
    catch (error) {
        res.status(500).json({ message: "Error getting orders" });
    }
};
exports.getAllOutGoingOrdersWarehouse = getAllOutGoingOrdersWarehouse;
// get all order Come to our Warehouse
const getAllIncommingOrdersWarehouse = async (req, res) => {
    var _a, _b, _c;
    try {
        const orders = await prisma_1.default.order.findMany({
            where: {
                partnerId: (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id,
                destinationWarehouseId: (_c = req === null || req === void 0 ? void 0 : req.user) === null || _c === void 0 ? void 0 : _c.warehouseId
            },
            include: {
                partner: {
                    select: {
                        id: true,
                        contactEmail: true
                    }
                },
                items: {
                    select: {
                        id: true,
                        totalAmount: true,
                        orderId: true,
                        packageName: true,
                        pricingMethod: true,
                        packagePicture: true,
                        weight: true,
                        width: true,
                        quantity: true,
                        length: true,
                        volume: true,
                        notes: true,
                        priceRule: {
                            select: {
                                id: true,
                                basePrice: true,
                                minPrice: true,
                                pricePerItem: true,
                                pricePerKg: true,
                                pricePerVolume: true,
                                pricingMethod: true,
                            }
                        }
                    }
                },
                originWarehouse: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                destinationWarehouse: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            },
        });
        const newOrder = orders.map((order) => {
            var _a, _b, _c, _d;
            return {
                id: order.id,
                customerName: order.customerName,
                customerPhone: order.customerPhone,
                recipientName: order.recipientName,
                deliveryType: order.deliveryType,
                totalAmount: order.totalAmount,
                originWarehouseId: order.originWarehouseId,
                destinationWarehouseId: order.destinationWarehouseId,
                destinationAddress: order.destinationAddress,
                originWarehouse: ((_a = order.originWarehouse) === null || _a === void 0 ? void 0 : _a.name) || "N/A",
                destinationWarehouse: ((_b = order.destinationWarehouse) === null || _b === void 0 ? void 0 : _b.name) || "N/A",
                status: order.status,
                paymentStatus: order.paymentStatus,
                scheduledTime: order.scheduledTime,
                createdAt: order.createdAt,
                partner: {
                    id: ((_c = order.partner) === null || _c === void 0 ? void 0 : _c.id) || "N/A",
                    contactEmail: ((_d = order.partner) === null || _d === void 0 ? void 0 : _d.contactEmail) || "N/A"
                },
                orderItems: order.items.map(item => ({
                    id: item.id,
                    orderId: item.orderId,
                    packageName: item.packageName,
                    packagePicture: item.packagePicture ? `${process.env.BACKEND_URL}/images/${item.packagePicture}` : null,
                    quantity: item.quantity,
                    length: item.length,
                    volume: item.volume,
                    notes: item.notes,
                    priceRule: item.priceRule,
                    pricingMethod: item.pricingMethod,
                    totalAmount: item.totalAmount,
                    weight: item.weight,
                    width: item.width,
                })),
            };
        });
        res.status(200).json(newOrder);
    }
    catch (error) {
        res.status(500).json({ message: "Error getting orders" });
    }
};
exports.getAllIncommingOrdersWarehouse = getAllIncommingOrdersWarehouse;
// payment of order
const paymentOfOrder = async (req, res) => {
    var _a, _b, _c;
    const externalId = Math.floor(Math.random() * 1000000000).toString();
    // const validationSchema = z.object({
    //     paymentMethod: z.string().optional(),
    //     phoneNumber: z.string().regex(/^[0-9]{10}$/).optional(),
    // });
    const token = (_a = req.user) === null || _a === void 0 ? void 0 : _a.authToken;
    const platform = (_b = req.user) === null || _b === void 0 ? void 0 : _b.platform;
    const { paymentMethod, phoneNumber } = req.body;
    try {
        const orderId = (_c = req === null || req === void 0 ? void 0 : req.params) === null || _c === void 0 ? void 0 : _c.orderId;
        // if order does not exist
        const orderExist = await prisma_1.default.order.findUnique({
            where: {
                id: orderId,
                paymentStatus: 'PAID'
            }
        });
        if (orderExist) {
            return res.status(400).json({ message: "Order already paid" });
        }
        await prisma_1.default.$transaction(async (tx) => {
            var _a, _b, _c, _d, _e, _f, _g, _h;
            const order = await tx.order.update({
                where: {
                    id: orderId
                },
                data: {
                    paymentStatus: paymentMethod === "CASH" ? "PAID" : "PENDING"
                }
            });
            // update invoice
            const invoice = await tx.invoice.update({
                where: {
                    orderId: orderId
                },
                data: {
                    amount: (_a = order.totalAmount) !== null && _a !== void 0 ? _a : 0,
                    paidAmount: (_b = order.totalAmount) !== null && _b !== void 0 ? _b : 0,
                    status: paymentMethod === "CASH" ? "PAID" : "PENDING"
                },
            });
            // payment
            if (paymentMethod === "MOBILE_MONEY") {
                try {
                    const response = await axios_1.default.post(`${process.env.PAYMENT_BACKEND_URL}/api/v1/momo/request-to-pay`, {
                        externalId,
                        amount: order.totalAmount,
                        telephone: phoneNumber
                    }, {
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`,
                            'x-platform': platform
                        }
                    });
                    if (!((_c = req === null || req === void 0 ? void 0 : req.user) === null || _c === void 0 ? void 0 : _c.id)) {
                        return res.status(400).json({ message: "User not found" });
                    }
                    if (response.status === 202) {
                        await tx.payment.create({
                            data: {
                                orderId: orderId,
                                payerId: (_d = req === null || req === void 0 ? void 0 : req.user) === null || _d === void 0 ? void 0 : _d.id,
                                transactionId: response.externalId,
                                amount: (_e = order.totalAmount) !== null && _e !== void 0 ? _e : 0,
                                method: paymentMethod,
                                invoiceId: invoice.id,
                                status: "PENDING",
                            }
                        });
                        return res.status(200).json({ message: "payment Successful done!", referenceId: response.referenceId, externalId: response.externalId });
                    }
                    else {
                        return res.status(400).json({ message: "payment Failed" });
                    }
                }
                catch (error) {
                    console.log(error);
                    return res.status(500).json({ message: "Error getting orders" });
                }
            }
            else {
                await tx.payment.create({
                    data: {
                        orderId: orderId,
                        payerId: (_f = req === null || req === void 0 ? void 0 : req.user) === null || _f === void 0 ? void 0 : _f.id,
                        amount: (_g = order.totalAmount) !== null && _g !== void 0 ? _g : 0,
                        method: paymentMethod,
                        invoiceId: invoice.id,
                        status: paymentMethod === "CASH" ? "PAID" : "PENDING",
                    }
                });
            }
            if (paymentMethod === "CASH") {
                await axios_1.default.post(`${process.env.PAYMENT_BACKEND_URL}/add/cash/payment`, {
                    externalId,
                    amount: order.totalAmount,
                    telephone: phoneNumber
                }, {
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`,
                        'x-platform': platform
                    }
                });
                if (!((_h = req === null || req === void 0 ? void 0 : req.user) === null || _h === void 0 ? void 0 : _h.id)) {
                    return res.status(400).json({ message: "User not found" });
                }
                res.status(200).json({ message: "payment Successful done!" });
            }
            else {
                res.status(200).json({ message: "payment is Pending we Are waiting for your confirmation" });
            }
        });
        res.status(200).json({ message: "payment is Pending we Are waiting for your confirmation" });
    }
    catch (error) {
        res.status(500).json({ message: "Error getting orders" });
    }
};
exports.paymentOfOrder = paymentOfOrder;
// get order invoice
const getOrderInvoice = async (req, res) => {
    var _a;
    try {
        const orderId = (_a = req === null || req === void 0 ? void 0 : req.params) === null || _a === void 0 ? void 0 : _a.orderId;
        const invoice = await prisma_1.default.invoice.findUnique({
            where: {
                orderId: orderId
            },
            include: {
                order: {
                    include: {
                        items: {
                            select: {
                                id: true,
                                totalAmount: true,
                                pricingMethod: true,
                                packageName: true,
                                packagePicture: true,
                                quantity: true,
                                length: true,
                                volume: true,
                                notes: true,
                                weight: true,
                                height: true,
                                width: true,
                                priceRule: {
                                    select: {
                                        id: true,
                                        basePrice: true,
                                        minPrice: true,
                                        pricePerItem: true,
                                        pricePerKg: true,
                                        pricePerVolume: true,
                                        pricingMethod: true,
                                    }
                                }
                            }
                        },
                        originWarehouse: true,
                        destinationWarehouse: true,
                    }
                }
            }
        });
        res.status(200).json(invoice);
    }
    catch (err) {
        res.status(500).json({ message: "Error getting invoice" });
    }
};
exports.getOrderInvoice = getOrderInvoice;
// creating report show all total orders withing 7 days
const totalOrdersWithin7Days = async (req, res) => {
    var _a;
    try {
        const orders = await prisma_1.default.order.count({
            where: {
                originWarehouseId: (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.warehouseId,
                createdAt: {
                    gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days ago
                }
            }
        });
        res.status(200).json(orders);
    }
    catch (error) {
        res.status(500).json({ message: "Error getting orders" });
    }
};
exports.totalOrdersWithin7Days = totalOrdersWithin7Days;
// total orders within 7 days by partner admin
const totalOrdersWithin7DaysPartnerAdmin = async (req, res) => {
    var _a, _b;
    try {
        const orders = await prisma_1.default.order.count({
            where: {
                partnerId: (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id,
                createdAt: {
                    gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days ago
                }
            }
        });
        res.status(200).json(orders);
    }
    catch (error) {
        res.status(500).json({ message: "Error getting orders" });
    }
};
exports.totalOrdersWithin7DaysPartnerAdmin = totalOrdersWithin7DaysPartnerAdmin;
// total revenue within 7 days from payment
const totalRevenueWithin7Days = async (req, res) => {
    var _a;
    try {
        const revenue = await prisma_1.default.order.aggregate({
            where: {
                originWarehouseId: (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.warehouseId,
                createdAt: {
                    gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days ago
                },
                payments: {
                    some: {
                        status: 'PAID'
                    }
                }
            },
            _sum: {
                totalAmount: true
            }
        });
        res.status(200).json(revenue);
    }
    catch (error) {
        res.status(500).json({ message: "Error getting revenue" });
    }
};
exports.totalRevenueWithin7Days = totalRevenueWithin7Days;
// get revenues with 7days partner admin 
const totalRevenueWithin7DaysPartnerAdmin = async (req, res) => {
    var _a, _b;
    try {
        const revenue = await prisma_1.default.order.aggregate({
            where: {
                partnerId: (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id,
                createdAt: {
                    gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days ago
                },
                payments: {
                    some: {
                        status: 'PAID'
                    }
                }
            },
            _sum: {
                totalAmount: true
            }
        });
        res.status(200).json(revenue);
    }
    catch (error) {
        res.status(500).json({ message: "Error getting revenue" });
    }
};
exports.totalRevenueWithin7DaysPartnerAdmin = totalRevenueWithin7DaysPartnerAdmin;
// generate average delivered within 7 days
const averageDeliveredWithin7Days = async (req, res) => {
    var _a;
    try {
        const deliveredOrders = await prisma_1.default.order.findMany({
            where: {
                originWarehouseId: (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.warehouseId,
                status: 'DELIVERED',
                createdAt: {
                    gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days ago
                }
            }
        });
        const average = deliveredOrders.reduce((acc, order) => acc + Number(order.totalAmount), 0) / (deliveredOrders.length || 1);
        res.status(200).json({ averageDelivered: average });
    }
    catch (error) {
        res.status(500).json({ message: "Error getting average delivered" });
    }
};
exports.averageDeliveredWithin7Days = averageDeliveredWithin7Days;
// get all delivered by partner admin
const averageDeliveredWithin7DaysPartnerAdmin = async (req, res) => {
    var _a, _b;
    try {
        const deliveredOrders = await prisma_1.default.order.findMany({
            where: {
                partnerId: (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id,
                status: 'DELIVERED',
                createdAt: {
                    gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days ago
                }
            }
        });
        const average = deliveredOrders.reduce((acc, order) => acc + Number(order.totalAmount), 0) / (deliveredOrders.length || 1);
        res.status(200).json({ averageDelivered: average });
    }
    catch (error) {
        res.status(500).json({ message: "Error getting average delivered" });
    }
};
exports.averageDeliveredWithin7DaysPartnerAdmin = averageDeliveredWithin7DaysPartnerAdmin;
// customer submit currier orders
// export const customerSubmitCourier = async (req: Request, res: Response) => {
//     const riderId = req.params;
//     const serviceType = req?.params;
//     if (riderId) {
//         return res.status(404).json({ message: "Rider not found" });
//     }
//     const origin_coords = {
//         lat: req.body.origin.originLat,
//         lng: req.body.origin.originLng
//     };
//     const destination_cooards = {
//         lat: req.body.destination.destinationLat,
//         lng: req.body.destination.destinationLng
//     }
//     try {
//         // exist rider location
//         const existRider = await redis.existRiderLocation(riderId);
//         if (!existRider) {
//             return res.status(404).json({ message: "Rider not found" });
//         }
//         const { distance, eta } = await redis.calculateExactDistance(origin_coords, destination_cooards);
//         if (!distance || !eta) {
//             return res.status(404).json({ message: "Distance or eta not found" });
//         }
//         // get courier pricing
//         const courierPricing = await prisma.courierPricingTable.findFirst({
//             where: {
//                 courierId: riderId,
//             }
//         });
//         if (!courierPricing) {
//             return res.status(404).json({ message: "Courier pricing not found" });
//         }
//         // get courier order address
//         const totalAmount = Number(courierPricing.baseFare) + Number(courierPricing.perKmRate ? Number(courierPricing.perKmRate) * distance : 0) + Number(courierPricing.perMinuteRate ? Number(courierPricing.perMinuteRate) * (eta?.driving ?? 0) : 0);
//         const {
//             orderCode,
//             courierOrderAddressId,
//             orderType,
//             packageWeight,
//             passengerCount,
//             receiverName,
//             receiverPhone,
//             receiverNote,
//             originName,
//             destinationName,
//             destinationLat,
//             destinationLng,
//             originNote,
//             destinationNote,
//         } = req.body;
//         if (!req.user?.id) {
//             return res.status(400).json({
//                 message: 'User not authenticated'
//             });
//         }
//         await prisma.$transaction(async (tx) => {
//             const createOrders = await tx.courierOrders.create({
//                 data: {
//                     customerId: req.user?.id.toString(),
//                     courierOrderAddressId: courierOrderAddressId,
//                     orderCode,
//                     courierPricingId: courierPricing.id,
//                     orderType,
//                     packageWeight,
//                     passengerCount,
//                     totalAmount,
//                     totalKm: distance,
//                     totalMinutes: eta?.driving ?? 0,
//                     paymentStatus: 'PENDING',
//                     status: 'PENDING',
//                 }
//             });
//             await tx.courierOrderAddress.create({
//                 data:{
//                     courierOrderId: createOrders.id,
//                     originLat: origin_coords.lat,
//                     originLng: origin_coords.lng,
//                     destinationLat: destination_cooards.lat,
//                     destinationLng: destination_cooards.lng,
//                     originName,
//                     destinationName,
//                     receiverName,
//                     receiverPhone,
//                 }
//             })
//         })
//     }
// }
