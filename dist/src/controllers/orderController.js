"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getOrderInvoice = exports.paymentOfOrder = exports.getAllIncommingOrdersWarehouse = exports.getAllOutGoingOrdersWarehouse = exports.saveDeliveryDriver = exports.changeOrderStatus = exports.deleteOrderItem = exports.deleteOrder = exports.updateItemOrder = exports.getAllOrderItems = exports.updateOrder = exports.getOrderById = exports.createNewOrderItem = exports.createOrderMobile = exports.createNewOrder = exports.getAllPendingOrders = exports.getAllOrdersByMobileApp = exports.getMyOrders = exports.getAllOrders = void 0;
const prisma_1 = __importDefault(require("../lib/prisma"));
const zod_1 = require("zod");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const generators_1 = require("../utils/generators");
const paths_1 = require("../utils/paths");
const generateOrderCode_1 = require("../utils/generateOrderCode");
const socketService_1 = require("../sockets/socketService");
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
    try {
        const orders = await prisma_1.default.order.findMany({
            where: {
                clientId: clientId
            },
            orderBy: {
                createdAt: "asc",
            },
            include: {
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
            }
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
            // const invoice = await prisma.invoice.create({
            //     data: {
            //         orderId: order.id,
            //         partnerId: partnerId,
            //         dueDate: new Date(),
            //         amount: 0, // 
            //     }
            // })
        });
        res.status(201).json({ message: "Order created successfully" });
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
        let orderPartnerId = '';
        let orderWarehouseId = '';
        await prisma_1.default.$transaction(async (tx) => {
            var _a, _b, _c;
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
            orderPartnerId = order.partnerId;
            orderWarehouseId = order.originWarehouseId;
        });
        // get warehouse
        (0, socketService_1.getIO)().of('/staff')
            .to(`partner_${orderPartnerId}`)
            .to(`warehouse_${orderWarehouseId}`)
            .emit('order:refresh_order', { refresh_order: true });
        return;
        // res.status(200).json({ message: 'Order created successfully', orderId: orderId, orderCode: orderCodes, totalAmount: totalAmount });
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
                data: validatedData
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
        // check if deliveryIds is array
        if (Array.isArray(deliveryIds)) {
            // insert many orders to delivery
            await prisma_1.default.$transaction(async (tx) => {
                for (const deliveryId of deliveryIds) {
                    const warehouse = await tx.order.findUnique({
                        where: { id: deliveryId },
                        select: { destinationWarehouseId: true, originWarehouseId: true }
                    });
                    if (warehouse) {
                        const { deliveryQrCode } = (0, generators_1.generateOrderIdentifiers)();
                        // Generate unique delivery number for each delivery
                        const deliveryNumber = `DLV-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
                        await tx.delivery.create({
                            data: {
                                orderId: deliveryId,
                                vehicleDriverId: getVehicleDriveId.id,
                                status: 'PICKED_UP',
                                deliveryNumber: deliveryNumber,
                                originWarehouseId: warehouse.originWarehouseId,
                                destinationWarehouseId: warehouse.destinationWarehouseId,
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
    var _a;
    const { paymentMethod, phoneNumber, bankAccount, cardNumber, cardExpiry, cardCVC } = req.body;
    try {
        const orderId = (_a = req === null || req === void 0 ? void 0 : req.params) === null || _a === void 0 ? void 0 : _a.orderId;
        await prisma_1.default.$transaction(async (tx) => {
            var _a, _b, _c;
            const order = await tx.order.update({
                where: {
                    id: orderId
                },
                data: {
                    paymentStatus: "PAID"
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
                    status: "PAID"
                },
            });
            // payment
            await tx.payment.create({
                data: {
                    orderId: orderId,
                    amount: (_c = order.totalAmount) !== null && _c !== void 0 ? _c : 0,
                    method: paymentMethod,
                    invoiceId: invoice.id,
                    status: "PAID",
                }
            });
        });
        res.status(200).json({ message: "Payment of order success" });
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
