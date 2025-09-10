import { PrismaClient } from "@prisma/client";
export async function generateOrderCode(prisma: PrismaClient) {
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

export async function generateCourierOrderCode(prisma: PrismaClient) {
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
