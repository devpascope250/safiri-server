import prisma from "../lib/prisma";
import { Request, Response } from "express";
import { z } from "zod";
import fs from "fs";
import path from "path";
import { Prisma, type DeliveryType, type PaymentMethod, type PricingMethod, type PrismaClient, type ServiceType, type UserType } from "@prisma/client";
import { generateOrderIdentifiers } from '../utils/generators';
import { cleanupUploadedFiles } from "../utils/paths";
import { generateOrderCode } from "../utils/generateOrderCode";
import { getIO } from "../sockets/socketService";
import { socketNamespace } from "../utils/socketNamespace";
import redis from '../lib/redisCaches';
import { getTrackingEventsByDelivery } from "./trackingEventController";
import axios from 'axios';
import { generatePagination } from "../utils/paginationsGenerator";
const orderSchema = z.object({
    deliveryType: z.string(),
    clientId: z.string().optional(),
    originWarehouseId: z.string(),
    destinationWarehouseId: z.string(),
    destinationAddress: z.string(),
    totalAmount: z.number().min(0).optional(),
    carrierFee: z.number().min(0).optional(),
    partnerFee: z.number().min(0).optional(),
    customerName: z.string(),
    customerPhone: z.string(),
    customerEmail: z.string().optional(),
    scheduledTime: z.string().optional(),
    recipientName: z.string().optional(),
});

const createItemSchema = z.object({
    packageName: z.string({ message: "Package name is required" }),
    packagePicture: z.string().optional(),
    quantity: z.number().min(1, { message: "Quantity must be at least 1" }),
    length: z.number().min(0).nullable().optional(),
    volume: z.number().min(0).nullable().optional(),
    weight: z.number().min(0).nullable().optional(),
    height: z.number().min(0).nullable().optional(),
    width: z.number().nullable().optional(),
    totalAmount: z.coerce.number({ message: "Please provide required fields" }),
    batchNumber: z.string({ message: "the batch number is required" }),
    notes: z.string().optional(),
    packageTypeId: z.string({ message: "the package type is required please select it" }),
    priceRuleId: z.string({ message: "Pricing not find" }),
    pricingMethod: z.enum(["ITEM_COUNT_BASED", "VOLUME_BASED", "WEIGHT_BASED"]),
    orderId: z.string({ message: "order item not found" }),
});

const updateOrderSchema = z.object({
    deliveryType: z.string(),
    clientId: z.string().optional(),
    originWarehouseId: z.string(),
    destinationWarehouseId: z.string(),
    destinationAddress: z.string(),
    totalAmount: z.number().min(0).optional(),
    carrierFee: z.number().min(0).optional(),
    partnerFee: z.number().min(0).optional(),
    customerName: z.string(),
    customerPhone: z.string(),
    customerEmail: z.string().optional(),
    scheduledTime: z.string().optional(),
    recipientName: z.string().optional(),
});

const updateItemOrderSchema = z.object({
    packageName: z.string(),
    packagePicture: z.string().optional(),
    quantity: z.number().min(1, {
        message: "Quantity must be at least 1"
    }),
    unitPrice: z.number().min(0, {
        message: "Unit price cannot be negative"
    }),
    length: z.number().min(0).optional(),
    volume: z.number().min(0).optional(),
    notes: z.string().optional()
});
//get all orders
export const getAllOrders = async (req: Request, res: Response) => {
    const { pageNumber, pageSize } = req?.query;
    try {
        const warehouseId = req?.user?.warehouseId;
        const role = req?.user?.userType;
        
        // Set default values for pagination
        const currentPage = pageNumber ? parseInt(pageNumber as string) : 1;
        const itemsPerPage = pageSize ? parseInt(pageSize as string) : 10;
        const skip = (currentPage - 1) * itemsPerPage;
        
        // Get total count for pagination
        const totalItems = await prisma.order.count({
            where: {
                originWarehouseId: warehouseId && role === "PARTNER_STAFF" ? warehouseId : undefined
            }
        });

        const orders = await prisma.order.findMany({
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
            skip: skip,
            take: itemsPerPage,
            orderBy: {
                createdAt: 'desc' // Optional: add default ordering
            }
        });
        
        const newOrder = orders.map((order) => {
            return {
                id: order.id,
                customerName: order.customerName,
                customerPhone: order.customerPhone,
                deliveryType: order.deliveryType,
                totalAmount: order.totalAmount,
                originWarehouseId: order.originWarehouseId,
                destinationWarehouseId: order.destinationWarehouseId,
                destinationAddress: order.destinationAddress,
                originWarehouse: order.originWarehouse?.name || "N/A",
                destinationWarehouse: order.destinationWarehouse?.name || "N/A",
                status: order.status,
                paymentStatus: order.paymentStatus,
                scheduledTime: order.scheduledTime,
                createdAt: order.createdAt,
                partner: {
                    id: order.partner?.id || "N/A",
                    contactEmail: order.partner?.contactEmail || "N/A"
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
                    totalAmount: item.totalAmount,
                    pricingMethod: item.priceRule?.pricingMethod || "N/A",
                    priceRule: item?.priceRule,
                    weight: item.weight,
                    width: item.width,
                    height: item.height,
                })),
            }
        });
        
        // Generate pagination metadata
        const pagination = generatePagination(totalItems, currentPage, itemsPerPage);
        res.status(200).json({
            orders: newOrder,
            pagination: pagination
        });
    } catch (error) {
        console.error("Error getting orders:", error);
        res.status(500).json({ message: "Error getting orders" });
    }
}

// get my orders
export const getMyOrders = async (req: Request, res: Response) => {
    const warehouseId = req?.user?.warehouseId;
    const role = req?.user?.userType;
     const { pageNumber, pageSize } = req?.query;
    const currentPage = pageNumber ? parseInt(pageNumber as string) : 1;
    const itemsPerPage = pageSize ? parseInt(pageSize as string) : 20;
    const skip = (currentPage - 1) * itemsPerPage

    try {
        const totalOrders = await prisma.order.count({
            where: {
                partnerId: req?.user?.partner?.id,
                originWarehouseId: warehouseId && role === "PARTNER_STAFF" ? warehouseId : undefined
            }
        }
    );
        const orders = await prisma.order.findMany({
            where: {
                partnerId: req?.user?.partner?.id,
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
            take: itemsPerPage,
            skip: skip
        });

        const newOrder = orders.map((order) => {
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
                originWarehouse: order.originWarehouse?.name || "N/A",
                destinationWarehouse: order.destinationWarehouse?.name || "N/A",
                status: order.status,
                paymentStatus: order.paymentStatus,
                scheduledTime: order.scheduledTime,
                createdAt: order.createdAt,
                partner: {
                    id: order.partner?.id || "N/A",
                    contactEmail: order.partner?.contactEmail || "N/A"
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
            }
        });
        const pagination = generatePagination(totalOrders, currentPage, itemsPerPage);
        res.status(200).json({ orders: newOrder, pagination });
    } catch (error) {
        res.status(500).json({ message: "Error getting orders" });
    }
};

// get all orders by mobile

export const getAllOrdersByMobileApp = async (req: Request, res: Response) => {
    const clientId = req?.user?.id;
    if (!clientId) {
        return res.status(401).json({ message: "Unauthorized" });
    }
    try {
        const orders = await prisma.order.findMany({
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

        }
        );
        res.status(200).json(orders);
    } catch (error) {
        console.error("Error fetching orders:", error);
        res.status(500).json({ message: "Error fetching orders" });
    }
}

//  get all pending Orders
export const getAllPendingOrders = async (req: Request, res: Response) => {
    const partnerId = req?.user?.partner?.id;
    const warehouseId = req?.user?.warehouseId;
    const role = req?.user?.userType;
    try {
        const orders = await prisma.order.findMany({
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
                originWarehouseName: order.originWarehouse?.name || "N/A",
                destinationWarehouseName: order.destinationWarehouse?.name || "N/A",
                status: order.status,
                paymentStatus: order.paymentStatus,
                scheduledTime: order.scheduledTime,
                createdAt: order.createdAt,
                partner: {
                    id: order.partner?.id || "N/A",
                    contactEmail: order.partner?.contactEmail || "N/A"
                }
            }
        });
        res.status(200).json(newOrder);
    } catch (err) {
        console.log(err);
    }
}
export const createNewOrder = async (req: Request, res: Response) => {
    const { qrCode } = generateOrderIdentifiers();
    const partnerId = req.user?.partner?.id;
    if (!partnerId) {
        return res.status(400).json({ message: "Partner ID is required" });
    }
    /// create new order
    try {
        const { deliveryType, clientId, originWarehouseId,
            destinationWarehouseId, destinationAddress, totalAmount, carrierFee, partnerFee, customerName, customerPhone, customerEmail, recipientName,
            scheduledTime } =
            orderSchema.parse(req.body);

        // Ensure deliveryType is of type DeliveryType
        const deliveryTypeValue = deliveryType as DeliveryType;
        await prisma.$transaction(async (tx) => {
            const orderCode = await generateOrderCode(tx as PrismaClient);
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
                    totalAmount: totalAmount ?? 0,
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
            })

            res.status(201).json({ id: order.id });
        });
    } catch (error) {
        console.log(error);

        if (error instanceof z.ZodError) {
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
}

// create new order for mobile app
export const createOrderMobile = async (req: Request, res: Response) => {
    const { qrCode } = generateOrderIdentifiers();
    const { batchNumber } = generateOrderIdentifiers();
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    const packagePicture = files?.packagePicture?.[0];

    try {
        const { packageName, recipientName, recipientPhone,
            description,
            pricingMethod,
            priceRuleId,
            originWarehouseId,
            destinationWarehouseId,
            partnerId,
            packageTypeId } = req.body;

        // get details

        const user = await prisma.user.findUnique({
            where: {
                id: req?.user?.id
            },
            select: {
                lastName: true,
                firstName: true,
                phone: true
            }
        });

        if (!user) {
            cleanupUploadedFiles(files);
            return res.status(404).json({ message: 'user Account not existed' });
        }

        const rule = await prisma.priceRule.findUnique({
            where: { id: priceRuleId }
        });

        if (!rule) {
            cleanupUploadedFiles(files);
            return res.status(404).json({ message: 'Price rule not found' });
        }

        // Parse and validate numeric inputs
        const basePrice = Number(rule.basePrice) || 0;
        const pricePerItem = Number(rule.pricePerItem) || 0;
        const volumeCharge = Number(rule.pricePerVolume) || 0;
        const weightCharge = Number(rule?.pricePerKg) || 0;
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
        await prisma.$transaction(async (tx) => {
            const orderCode = await generateOrderCode(tx as PrismaClient);
            const order = await tx.order.create({
                data: {
                    customerName: user?.firstName + " " + user?.lastName,
                    customerPhone: user?.phone,
                    orderCode: orderCode,
                    qrCode: qrCode,
                    clientId: req?.user?.id ?? '',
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
                            packagePicture: packagePicture?.filename ?? "",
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

            staff_user_id = get_staff?.id ?? '';
        });
        const emitedwell = getIO().of('/web').to(`user_${staff_user_id.toString()}`).emit(socketNamespace.UPDATE_STAFF_OUTGOING_ORDER, { refresh_order: true });
        if (emitedwell) {
            console.log('Order created successfully', orderId, orderCodes, totalAmount);
        } else {
            console.log('Order not emitted successfull');
        }
        res.status(200).json({ message: 'Order created successfully', orderId: orderId, orderCode: orderCodes, totalAmount: totalAmount });
    } catch (error) {
        cleanupUploadedFiles(files);
        console.log(error);
        res.status(500).json({ message: 'There is Server error Please try again' });
    }

}

export const createNewOrderItem = async (req: Request, res: Response) => {

    const { batchNumber } = generateOrderIdentifiers();
    const { packageName, quantity, priceRuleId, pricingMethod, notes } = req?.body;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    const packagePicture = files?.packagePicture?.[0];
    try {
        const rule = await prisma.priceRule.findUnique({
            where: { id: priceRuleId }
        });

        if (!rule) {
            cleanupUploadedFiles(files);
            return res.status(404).json({ message: 'Price rule not found' });
        }



        // Check if order already delivered
        const getExistedDelivery = await prisma.delivery.findFirst({
            where: { orderId: req.params.orderId }
        });

        if (getExistedDelivery) {
            cleanupUploadedFiles(files);
            return res.status(400).json({ message: 'Cannot add item to already delivered order' });
        }

        // Parse and validate numeric inputs
        const basePrice = Number(rule.basePrice) || 0;
        const pricePerItem = Number(rule.pricePerItem) || 0;
        const volumeCharge = Number(rule.pricePerVolume) || 0;
        const weightCharge = Number(rule?.pricePerKg) || 0;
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
            packagePicture: packagePicture?.filename || "",
            packageTypeId: req.body.packageTypeId,
            priceRuleId,
            pricingMethod: pricingMethod as PricingMethod, // Add type assertion here
            orderId: req.params.orderId
        };

        // Validate with Zod schema
        const validatedData = createItemSchema.parse(orderItemData);

        await prisma.$transaction(async (tx) => {
            // Create the new order item
            await tx.orderItem.create({
                data: {
                    ...validatedData,
                    orderId: req.params.orderId,
                }
            });

            // Calculate new order total
            const items = await tx.orderItem.findMany({
                where: { orderId: req.params.orderId }
            });

            const newTotalAmount = items.reduce(
                (acc, item) => acc + (item.totalAmount?.toNumber() || 0),
                0
            );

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
    } catch (error) {
        cleanupUploadedFiles(files);
        console.error(error);
        if (error instanceof z.ZodError) {
            return res.status(400).json({ message: error?.errors[0]?.message });

        }
        res.status(500).json({
            error: 'Internal server error',
            message: error instanceof Error ? error.message : 'Unknown error'
        });
    }
};

export const getOrderById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const order = await prisma.order.findUnique({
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
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: 'Internal server error' });
    }
}

export const updateOrder = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        // check if existed in delivery
        const getExistedDelivery = await prisma.delivery.findFirst({
            where: {
                orderId: id
            }
        });
        if (getExistedDelivery) return res.status(400).json({ message: 'You can not Edit Order Already Delivered' });
        const { deliveryType, clientId, originWarehouseId,
            destinationWarehouseId, destinationAddress, totalAmount,
            carrierFee, partnerFee, customerName, customerPhone,
            customerEmail, scheduledTime, recipientName } =
            updateOrderSchema.parse(req.body);
        const deliveryTypeValue = deliveryType as DeliveryType
        const order = await prisma.order.update({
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
    } catch (error) {
        res.status(500).json({ message: "Error updating order" });
    }
}

// get all order items

export const getAllOrderItems = async (req: Request, res: Response) => {
    try {
        const { orderId } = req.params;
        const orderItems = await prisma.orderItem.findMany({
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
            }
        });
        res.status(200).json(nowOrderItems);
    } catch (error) {
        res.status(500).json({ message: "Error getting order items" });
    }
}

export const getRecentOrders = async(req: Request, res:Response) => {
    try {
        const orders = await prisma.order.findMany({
            where: {
                partnerId: req?.user?.partner?.id,
                originWarehouseId: req?.user?.warehouseId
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
                originWarehouseName: order.originWarehouse?.name || "N/A",
                destinationWarehouseName: order.destinationWarehouse?.name || "N/A",
                status: order.status,
                paymentStatus: order.paymentStatus,
                scheduledTime: order.scheduledTime,
                createdAt: order.createdAt,
                partner: {
                    id: order.partner?.id || "N/A",
                    contactEmail: order.partner?.contactEmail || "N/A",
                    name: order.partner?.name || "N/A",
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
            }
        });
        res.status(200).json(newOrder);
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Error getting orders" });
    }
}




// recent order by admin partner

export const getRecentOrdersAdminPartner = async(req: Request, res:Response) => {
    try {
        const orders = await prisma.order.findMany({
            where: {
                partnerId: req?.user?.partner?.id,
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
                originWarehouseName: order.originWarehouse?.name || "N/A",
                destinationWarehouseName: order.destinationWarehouse?.name || "N/A",
                status: order.status,
                paymentStatus: order.paymentStatus,
                scheduledTime: order.scheduledTime,
                createdAt: order.createdAt,
                partner: {
                    id: order.partner?.id || "N/A",
                    contactEmail: order.partner?.contactEmail || "N/A",
                    name: order.partner?.name || "N/A",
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
            }
        });
        res.status(200).json(newOrder);
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Error getting orders" });
    }
}

export const updateItemOrder = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { packageName, packagePicture, quantity, length, volume, notes } = updateItemOrderSchema.parse(req.body);
        const order = await prisma.orderItem.update({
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
    } catch (error) {
        res.status(500).json({ message: "Error updating order" });
    }
}


export const deleteOrder = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        // check if existed in delivery
        const getExistedDelivery = await prisma.delivery.findFirst({
            where: {
                orderId: id
            }
        });
        if (getExistedDelivery) return res.status(400).json({ message: 'You can not Delete Order Already Delivered' });
        const order = await prisma.$transaction([
            prisma.orderItem.deleteMany({ where: { orderId: id } }),
            prisma.order.delete({ where: { id: id } }),
        ]);
        res.status(200).json(order);
    } catch (error) {
        res.status(500).json({ message: "Error deleting order" });
    }
}
export const deleteOrderItem = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        // check if existed in delivery
        const getExistedDelivery = await prisma.delivery.findFirst({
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
        if (getExistedDelivery) return res.status(400).json({ message: 'You can not Delete Item of Order Already Delivered' });
        const getOrderItem = await prisma.orderItem.findUnique({
            where: {
                id: id
            }
        });
        if (!getOrderItem) {
            return res.status(500).json({ message: 'order item not exist' });
        }
        // delete image if exist
        if (getOrderItem.packagePicture) {
            const imagePath = path.join(__dirname, '..', '..', '..', 'uploads', getOrderItem.packagePicture);
            fs.unlinkSync(imagePath);
        }
        await prisma.$transaction(async (tx) => {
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
            const newTotalAmount = allItem.reduce((acc: number, item) => acc + (item?.totalAmount ? item.totalAmount.toNumber() : 0), 0);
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
    } catch (error) {
        res.status(500).json({ message: "Error deleting order item" });
    }
}

export const changeOrderStatus = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        // check if existed in delivery
        const getExistedDelivery = await prisma.delivery.findFirst({
            where: {
                orderId: id
            }
        });
        if (getExistedDelivery) return res.status(400).json({ message: 'You can not Edit the status of Order Already Delivered' });
        const order = await prisma.order.update({
            where: {
                id: id,
            },
            data: {
                status,
            }
        });
        getIO().of('/mobile')
            .to(`user_${order.clientId}`) // Only this user's room
            .emit(socketNamespace.UPDATED_CLIENT_ORDER, {
                orderId: order.id,
                status: order.status
            });
        res.status(200).json(order);
    } catch (error) {
        res.status(500).json({ message: "Error updating order" });
    }
};

// change order to dlivery

export const saveDeliveryDriver = async (req: Request, res: Response) => {
    try {
        const { driverId, vehicleId, deliveryIds } = req.body;
        if (!driverId || !vehicleId || !deliveryIds) {
            return res.status(500).json({ message: 'Please fill all fields' });
        }

        // get vehicleDriver id
        const getVehicleDriveId = await prisma.vehicleDriver.findUnique({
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
            await prisma.$transaction(async (tx) => {
                for (const deliveryId of deliveryIds) {
                    const order = await tx.order.findUnique({
                        where: { id: deliveryId },
                        select: { destinationWarehouseId: true, originWarehouseId: true }
                    });
                    if (order) {
                        const { deliveryQrCode } = generateOrderIdentifiers();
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
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: 'Error saving delivery' });
    }
}

// staff work get all orders from our warehouse



export const getAllOutGoingOrdersWarehouse = async (req: Request, res: Response) => {
    const { pageNumber, pageSize } = req?.query;
    const currentPage = pageNumber ? parseInt(pageNumber as string) : 1;
    const itemsPerPage = pageSize ? parseInt(pageSize as string) : 20;
    const skip = (currentPage - 1) * itemsPerPage
    try {
        const totalOrders = await prisma.order.count({
            where: {
                partnerId: req?.user?.partner?.id,
                originWarehouseId: req?.user?.warehouseId
            },
        });

        const orders = await prisma.order.findMany({
            where: {
                partnerId: req?.user?.partner?.id,
                originWarehouseId: req?.user?.warehouseId
            },
            orderBy: {
                createdAt: 'desc'
            },
            take: itemsPerPage,
            skip: skip,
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
                originWarehouseName: order.originWarehouse?.name || "N/A",
                destinationWarehouseName: order.destinationWarehouse?.name || "N/A",
                status: order.status,
                paymentStatus: order.paymentStatus,
                scheduledTime: order.scheduledTime,
                createdAt: order.createdAt,
                partner: {
                    id: order.partner?.id || "N/A",
                    contactEmail: order.partner?.contactEmail || "N/A",
                    name: order.partner?.name || "N/A",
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
            }
        });
        const pagination = generatePagination(totalOrders, currentPage, itemsPerPage);
        res.status(200).json({ orders: newOrder, pagination });
    } catch (error) {
        res.status(500).json({ message: "Error getting orders" });
    }
}

// get all order Come to our Warehouse
export const getAllIncommingOrdersWarehouse = async (req: Request, res: Response) => {
    try {
        const { pageNumber, pageSize } = req?.query;
        const currentPage = pageNumber ? parseInt(pageNumber as string) : 1;
        const itemsPerPage = pageSize ? parseInt(pageSize as string) : 20;
        const skip = (currentPage - 1) * itemsPerPage;

        const totalOrders = await prisma.order.count({
            where: {
                partnerId: req?.user?.partner?.id,
                destinationWarehouseId: req?.user?.warehouseId
            },
        });

        const orders = await prisma.order.findMany({
            where: {
                partnerId: req?.user?.partner?.id,
                destinationWarehouseId: req?.user?.warehouseId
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
            take: itemsPerPage,
            skip: skip
        });

        const newOrder = orders.map((order) => {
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
                originWarehouse: order.originWarehouse?.name || "N/A",
                destinationWarehouse: order.destinationWarehouse?.name || "N/A",
                status: order.status,
                paymentStatus: order.paymentStatus,
                scheduledTime: order.scheduledTime,
                createdAt: order.createdAt,
                partner: {
                    id: order.partner?.id || "N/A",
                    contactEmail: order.partner?.contactEmail || "N/A"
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
            }
        });
        const pagination = generatePagination(totalOrders, currentPage, itemsPerPage);
        res.status(200).json({ orders: newOrder, pagination });
    } catch (error) {
        res.status(500).json({ message: "Error getting orders" });
    }
}


// payment of order

export const paymentOfOrder = async (req: Request, res: Response) => {
    const externalId = Math.floor(Math.random() * 1000000000).toString();
    // const validationSchema = z.object({
    //     paymentMethod: z.string().optional(),
    //     phoneNumber: z.string().regex(/^[0-9]{10}$/).optional(),
    // });

    const token = req.user?.authToken;
    const platform = req.user?.platform;
    const { paymentMethod, phoneNumber } = req.body;
    try {
        const orderId = req?.params?.orderId;
        // if order does not exist
        const orderExist = await prisma.order.findUnique({
            where: {
                id: orderId,
                paymentStatus: 'PAID'
            }
        });
        if (orderExist) {
            return res.status(400).json({ message: "Order already paid" });
        }
        await prisma.$transaction(async (tx) => {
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
                    amount: order.totalAmount ?? 0,
                    paidAmount: order.totalAmount ?? 0,
                    status: paymentMethod === "CASH" ? "PAID" : "PENDING"
                },
            });
            // payment

            if (paymentMethod === "MOBILE_MONEY") {
                try {
                    const response = await axios.post(`${process.env.PAYMENT_BACKEND_URL}/api/v1/momo/request-to-pay`,
                        {
                            externalId,
                            amount: order.totalAmount,
                            telephone: phoneNumber
                        },
                        {
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${token}`,
                                'x-platform': platform
                            }
                        }
                    ) as { status: number, referenceId: string, externalId: string };
                    if (!req?.user?.id) {
                        return res.status(400).json({ message: "User not found" });
                    }
                    if (response.status === 202) {
                        await tx.payment.create({
                            data: {
                                orderId: orderId,
                                payerId: req?.user?.id,
                                transactionId: response.externalId,
                                amount: order.totalAmount ?? 0,
                                method: paymentMethod as PaymentMethod,
                                invoiceId: invoice.id,
                                status: "PENDING",
                            }
                        });

                        return res.status(200).json({ message: "payment Successful done!", referenceId: response.referenceId, externalId: response.externalId });
                    } else {
                        return res.status(400).json({ message: "payment Failed" });
                    }

                } catch (error) {
                    console.log(error);
                    return res.status(500).json({ message: "Error getting orders" });
                }
            } else {
                await tx.payment.create({
                    data: {
                        orderId: orderId,
                        payerId: req?.user?.id,
                        amount: order.totalAmount ?? 0,
                        method: paymentMethod as PaymentMethod,
                        invoiceId: invoice.id,
                        status: paymentMethod === "CASH" ? "PAID" : "PENDING",
                    }
                });
            }

             if (paymentMethod === "CASH") {
            await axios.post(`${process.env.PAYMENT_BACKEND_URL}/add/cash/payment`,
                {
                    externalId,
                    amount: order.totalAmount,
                    telephone: phoneNumber
                },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`,
                        'x-platform': platform
                    }
                }
            );
            if (!req?.user?.id) {
                return res.status(400).json({ message: "User not found" });
            }
            res.status(200).json({ message: "payment Successful done!" });
        } else {
            res.status(200).json({ message: "payment is Pending we Are waiting for your confirmation" });
        }
        });
     res.status(200).json({ message: "payment is Pending we Are waiting for your confirmation" });
    } catch (error) {
        res.status(500).json({ message: "Error getting orders" });
    }
};

// get order invoice
export const getOrderInvoice = async (req: Request, res: Response) => {
    try {
        const orderId = req?.params?.orderId;
        const invoice = await prisma.invoice.findUnique({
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
    } catch (err) {
        res.status(500).json({ message: "Error getting invoice" });
    }
}

// creating report show all total orders withing 7 days

export const totalOrdersWithin7Days = async(req: Request, res:Response) => {
    try {
        const orders = await prisma.order.count({
            where: {
                originWarehouseId: req?.user?.warehouseId,
                createdAt: {
                    gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days ago
                }
            }
        });
        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ message: "Error getting orders" });
    }
}


// total orders within 7 days by partner admin

export const totalOrdersWithin7DaysPartnerAdmin = async(req: Request, res:Response) => {
    try {
        const orders = await prisma.order.count({
            where: {
                partnerId: req?.user?.partner?.id,
                createdAt: {
                    gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days ago
                }
            }
        });
        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ message: "Error getting orders" });
    }
}

// total revenue within 7 days from payment

export const totalRevenueWithin7Days = async (req: Request, res: Response) => {
    try {
        const revenue = await prisma.order.aggregate({
            where: {
                originWarehouseId: req?.user?.warehouseId,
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
    } catch (error) {
        res.status(500).json({ message: "Error getting revenue" });
    }
}

// get revenues with 7days partner admin 
export const totalRevenueWithin7DaysPartnerAdmin = async (req: Request, res: Response) => {
    try {
        const revenue = await prisma.order.aggregate({
            where: {
                partnerId: req?.user?.partner?.id,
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
    } catch (error) {
        res.status(500).json({ message: "Error getting revenue" });
    }
}


// generate average delivered within 7 days

export const averageDeliveredWithin7Days = async (req: Request, res: Response) => {
    try {
        const deliveredOrders = await prisma.order.findMany({
            where: {
                originWarehouseId: req?.user?.warehouseId,
                status: 'DELIVERED',
                createdAt: {
                    gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days ago
                }
            }
        });
        const average = deliveredOrders.reduce((acc, order) => acc + Number(order.totalAmount), 0) / (deliveredOrders.length || 1);
        res.status(200).json({ averageDelivered: average });
    } catch (error) {
        res.status(500).json({ message: "Error getting average delivered" });
    }
}

// get all delivered by partner admin

export const averageDeliveredWithin7DaysPartnerAdmin = async (req: Request, res: Response) => {
    try {
        const deliveredOrders = await prisma.order.findMany({
            where: {
                partnerId: req?.user?.partner?.id,
                status: 'DELIVERED',
                createdAt: {
                    gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days ago
                }
            }
        });
        const average = deliveredOrders.reduce((acc, order) => acc + Number(order.totalAmount), 0) / (deliveredOrders.length || 1);
        res.status(200).json({ averageDelivered: average });
    } catch (error) {
        res.status(500).json({ message: "Error getting average delivered" });
    }
}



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