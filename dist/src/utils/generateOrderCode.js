"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateOrderCode = generateOrderCode;
exports.generateCourierOrderCode = generateCourierOrderCode;
async function generateOrderCode(prisma) {
    const currentYear = new Date().getFullYear();
    const latestOrder = await prisma.order.findFirst({
        where: {
            orderCode: {
                startsWith: `ORD-${currentYear}`,
            },
        },
        orderBy: {
            createdAt: 'desc',
        },
    });
    let nextNumber = 1;
    if (latestOrder) {
        const lastCode = latestOrder.orderCode;
        const parts = lastCode.split('-');
        nextNumber = parseInt(parts[2]) + 1;
    }
    const paddedNumber = String(nextNumber).padStart(6, '0');
    return `ORD-${currentYear}-${paddedNumber}`;
}
//
async function generateCourierOrderCode(prisma) {
    const currentYear = new Date().getFullYear();
    const latestOrder = await prisma.courierOrders.findFirst({
        where: {
            orderCode: {
                startsWith: `COO-${currentYear}`,
            },
        },
        orderBy: {
            createdAt: 'desc',
        },
    });
    let nextNumber = 1;
    if (latestOrder) {
        const lastCode = latestOrder.orderCode;
        const parts = lastCode.split('-');
        nextNumber = parseInt(parts[2]) + 1;
    }
    const paddedNumber = String(nextNumber).padStart(6, '0');
    return `COO-${currentYear}-${paddedNumber}`;
}
