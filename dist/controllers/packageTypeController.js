"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deletePackageType = exports.updatePackageType = exports.getAllPackageTypeAdmin = exports.getAllPackageTypeByOrder = exports.getAllPackageType = void 0;
exports.createPackageType = createPackageType;
const zod_1 = require("zod");
const prisma_1 = __importDefault(require("../lib/prisma"));
const packagetypeSchema = zod_1.z.object({
    name: zod_1.z.string(),
    description: zod_1.z.string().optional(),
    isActive: zod_1.z.boolean().optional(),
});
async function createPackageType(req, res) {
    try {
        const { name, description } = packagetypeSchema.parse(req.body);
        // if exist
        const existedPackageType = await prisma_1.default.packageType.findFirst({
            where: {
                name,
            }
        });
        if (existedPackageType) {
            return res.status(400).json({ message: "Package Type already exist" });
        }
        const packageType = await prisma_1.default.packageType.create({
            data: {
                name,
                description,
                isActive: true
            },
        });
        res.status(201).json(packageType);
    }
    catch (err) {
        if (err instanceof zod_1.z.ZodError) {
            res.status(400).json({ message: err.errors[0] });
        }
        else {
            console.log(err);
            res.status(500).json({ message: "there is Server error" });
        }
    }
}
// get all active pachagetye
const getAllPackageType = async (req, res) => {
    try {
        const packageType = await prisma_1.default.packageType.findMany({
            where: {
                isActive: true,
            },
        });
        res.status(200).json(packageType);
    }
    catch (err) {
        console.log(err);
        res.status(500).json({ message: "there is Server error" });
    }
};
exports.getAllPackageType = getAllPackageType;
// get all package-type-by-order
const getAllPackageTypeByOrder = async (req, res) => {
    var _a;
    try {
        const orderId = (_a = req === null || req === void 0 ? void 0 : req.params) === null || _a === void 0 ? void 0 : _a.id;
        // get orgin and destination from order
        const order = await prisma_1.default.order.findUnique({
            where: {
                id: orderId
            },
            select: {
                destinationWarehouseId: true,
                originWarehouseId: true,
            },
        });
        const packageType = await prisma_1.default.packageType.findMany({
            orderBy: {
                name: 'asc',
            },
            where: {
                isActive: true,
                priceRules: {
                    some: {
                        originWarehouseId: order === null || order === void 0 ? void 0 : order.originWarehouseId,
                        destinationWarehouseId: order === null || order === void 0 ? void 0 : order.destinationWarehouseId,
                        isActive: true,
                    }
                }
            },
            include: {
                priceRules: {
                    where: {
                        originWarehouseId: order === null || order === void 0 ? void 0 : order.originWarehouseId,
                        destinationWarehouseId: order === null || order === void 0 ? void 0 : order.destinationWarehouseId,
                        isActive: true,
                    }
                }
            }
        });
        res.status(200).json(packageType);
    }
    catch (err) {
        console.log(err);
        res.status(500).json({ message: "there is Server error" });
    }
};
exports.getAllPackageTypeByOrder = getAllPackageTypeByOrder;
// get all package type as admin
const getAllPackageTypeAdmin = async (req, res) => {
    try {
        const packageType = await prisma_1.default.packageType.findMany();
        res.status(200).json(packageType);
    }
    catch (err) {
        console.log(err);
        res.status(500).json({ message: "there is Server error" });
    }
};
exports.getAllPackageTypeAdmin = getAllPackageTypeAdmin;
// update package type
const updatePackageType = async (req, res) => {
    try {
        const { name, description, isActive } = packagetypeSchema.parse(req.body);
        const { id } = req.params;
        const packageType = await prisma_1.default.packageType.update({
            where: {
                id: id,
            },
            data: {
                name,
                description,
                isActive
            },
        });
        res.status(200).json(packageType);
    }
    catch (err) {
        if (err instanceof zod_1.z.ZodError) {
            res.status(400).json({ message: err.errors[0] });
        }
        else {
            console.log(err);
            res.status(500).json({ message: "there is Server error" });
        }
    }
};
exports.updatePackageType = updatePackageType;
// delete package type
const deletePackageType = async (req, res) => {
    try {
        const { id } = req.params;
        const packageType = await prisma_1.default.packageType.update({
            where: {
                id: id,
            },
            data: {
                isActive: false
            },
        });
        res.status(200).json(packageType);
    }
    catch (err) {
        console.log(err);
        res.status(500).json({ message: "there is Server error" });
    }
};
exports.deletePackageType = deletePackageType;
