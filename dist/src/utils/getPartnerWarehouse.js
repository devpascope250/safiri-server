"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPartnerWarehouse = void 0;
const prisma_1 = __importDefault(require("../lib/prisma"));
const getPartnerWarehouse = async (orderId) => {
    const response = await prisma_1.default.order.findUnique({
        where: {
            id: orderId
        },
        select: {
            originWarehouseId: true,
            partnerId: true
        }
    });
};
exports.getPartnerWarehouse = getPartnerWarehouse;
