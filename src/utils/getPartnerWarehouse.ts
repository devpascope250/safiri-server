import prisma from "../lib/prisma";

export const getPartnerWarehouse = async (orderId: string) => {
    const response = await prisma.order.findUnique({
        where: {
            id: orderId
        },
        select: {
           originWarehouseId: true,
           partnerId: true
        }
    })
    
}