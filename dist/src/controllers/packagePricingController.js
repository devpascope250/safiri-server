"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updatePackagePricing = exports.getActivePackagePricing = exports.getAllPackagePricing = exports.createPackagePricing = void 0;
const prisma_1 = __importDefault(require("../lib/prisma"));
const zod_1 = require("zod");
const pricingSchema = zod_1.z.object({
    name: zod_1.z.string(),
    description: zod_1.z.string().optional(),
    packageTypeId: zod_1.z.string(),
    originWarehouseId: zod_1.z.string().optional(),
    destinationWarehouseId: zod_1.z.string().optional(),
    pricingMethod: zod_1.z.string(),
    basePrice: zod_1.z.coerce.number(),
    pricePerKg: zod_1.z.coerce.number().optional(),
    pricePerVolume: zod_1.z.coerce.number().optional(),
    pricePerItem: zod_1.z.coerce.number().optional(),
    minPrice: zod_1.z.coerce.number(),
    maxPrice: zod_1.z.number().optional(),
    isActive: zod_1.z.boolean().optional(),
});
const createPackagePricing = async (req, res) => {
    var _a, _b, _c;
    try {
        const pricing = pricingSchema.parse(req.body);
        // check existed
        const existed = await prisma_1.default.priceRule.findFirst({
            where: {
                originWarehouseId: pricing.originWarehouseId,
                destinationWarehouseId: pricing.destinationWarehouseId,
                packageTypeId: pricing.packageTypeId,
                // pricingMethod: pricing.pricingMethod as PricingMethod,
            }
        });
        if (existed) {
            return res.status(400).json({ message: `${pricing.name} already existed` });
        }
        const partnerId = (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id;
        if (!partnerId) {
            return res.status(400).json({ message: "You're not authorized to perform this action" });
        }
        await prisma_1.default.priceRule.create({
            data: {
                name: pricing.name,
                description: pricing.description,
                partnerId: partnerId,
                packageTypeId: pricing.packageTypeId,
                originWarehouseId: pricing.originWarehouseId,
                destinationWarehouseId: pricing.destinationWarehouseId,
                pricingMethod: pricing.pricingMethod,
                basePrice: pricing.basePrice,
                pricePerKg: pricing.pricePerKg,
                pricePerVolume: pricing.pricePerVolume,
                pricePerItem: pricing.pricePerItem,
                minPrice: pricing.minPrice,
                maxPrice: pricing.maxPrice,
                isActive: (_c = pricing.isActive) !== null && _c !== void 0 ? _c : true,
            }
        });
        res.status(201).json({ message: 'Created successfully' });
    }
    catch (error) {
        console.log(error);
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ message: error.errors[0].message });
        }
        res.status(400).json({ message: "Invalid request" });
    }
};
exports.createPackagePricing = createPackagePricing;
// get all my pricing
const getAllPackagePricing = async (req, res) => {
    var _a, _b;
    try {
        const partnerId = (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id;
        if (!partnerId) {
            return res.status(400).json({ error: "Invalid request" });
        }
        const pricing = await prisma_1.default.priceRule.findMany({
            where: {
                partnerId: partnerId,
            },
            include: {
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
            }
        });
        const newPricing = pricing.map((item) => {
            var _a, _b;
            return Object.assign(Object.assign({}, item), { originWarehouseName: (_a = item.originWarehouse) === null || _a === void 0 ? void 0 : _a.name, destinationWarehouseName: (_b = item.destinationWarehouse) === null || _b === void 0 ? void 0 : _b.name });
        });
        res.status(200).json(newPricing);
    }
    catch (error) {
        console.log(error);
        res.status(400).json({ message: "Invalid request" });
    }
};
exports.getAllPackagePricing = getAllPackagePricing;
// get pricing by only active
const getActivePackagePricing = async (req, res) => {
    var _a, _b;
    try {
        const partnerId = (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id;
        if (!partnerId) {
            return res.status(400).json({ error: "Invalid request" });
        }
        const pricing = await prisma_1.default.priceRule.findMany({
            where: {
                partnerId: partnerId,
                isActive: true,
            },
            include: {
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
            }
        });
        res.status(200).json(pricing);
    }
    catch (error) {
        res.status(400).json({ error: "Invalid request" });
    }
};
exports.getActivePackagePricing = getActivePackagePricing;
// upadate package pricing
const updatePackagePricing = async (req, res) => {
    var _a, _b, _c;
    try {
        const pricing = pricingSchema.parse(req.body);
        const partnerId = (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id;
        const { id } = req.params;
        if (!partnerId) {
            return res.status(400).json({ error: "Invalid request" });
        }
        await prisma_1.default.priceRule.update({
            where: {
                id: id
            },
            data: {
                name: pricing.name,
                description: pricing.description,
                packageTypeId: pricing.packageTypeId,
                originWarehouseId: pricing.originWarehouseId,
                destinationWarehouseId: pricing.destinationWarehouseId,
                pricingMethod: pricing.pricingMethod,
                basePrice: pricing.basePrice,
                pricePerKg: pricing.pricePerKg,
                pricePerVolume: pricing.pricePerVolume,
                pricePerItem: pricing.pricePerItem,
                minPrice: pricing.minPrice,
                maxPrice: pricing.maxPrice,
                isActive: (_c = pricing.isActive) !== null && _c !== void 0 ? _c : true,
            }
        });
        res.status(200).json({ message: 'Updated successfully' });
    }
    catch (err) {
        if (err instanceof zod_1.z.ZodError) {
            return res.status(400).json({ message: err.errors[0].message });
        }
        res.status(400).json({ message: "Invalid request" });
    }
};
exports.updatePackagePricing = updatePackagePricing;
