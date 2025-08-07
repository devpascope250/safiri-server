"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getWarehouseInventory = void 0;
const prisma_1 = __importDefault(require("../utils/prisma"));
const getWarehouseInventory = async (req, res) => {
    try {
        const { warehouseId } = req.params;
        const inventory = await prisma_1.default.warehouses.findUnique({
            where: { id: warehouseId },
            include: {
                inventory: {
                    include: {
                        product: true
                    }
                }
            }
        });
        res.json(inventory);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch inventory' });
    }
};
exports.getWarehouseInventory = getWarehouseInventory;
