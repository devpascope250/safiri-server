
import { generateOrderIdentifiers } from '../utils/generators'
import prisma from '../lib/prisma';
import { Request, Response } from 'express';
import { z } from 'zod';

import { DeliveryStatus } from '@prisma/client';
const { deliveryQrCode } = generateOrderIdentifiers();
const deliverySchema = z.object({
  orderId: z.string(),
  carrierId: z.string().optional(),
  originWarehouseId: z.string(),
  destinationWarehouseId: z.string(),
  status: z.enum([
    'PENDING',
    'ASSIGNED',
    'PICKED_UP',
    'IN_TRANSIT',
    'AT_WAREHOUSE',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'FAILED',
    'RETURNED',
  ]).optional(),
  proofOfDelivery: z.string().optional(), // optional and should be a URL
  vehicleDriverId: z.string()
});

export async function createDelivery(req: Request, res: Response) {
  const deliveryNumber = `DLV-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

  try {
    // ✅ Validate and parse input data
    const input = deliverySchema.parse(req.body);

    // ✅ Create the delivery
    const delivery = await prisma.delivery.create({
      data: {
        qrCode: deliveryQrCode,
        orderId: input.orderId,
        carrierId: input.carrierId,
        originWarehouseId: input.originWarehouseId,
        destinationWarehouseId: input.destinationWarehouseId,
        status: input.status ?? DeliveryStatus.PENDING,
        proofOfDelivery: input.proofOfDelivery,
        deliveryNumber,
        vehicleDriverId: input.vehicleDriverId, // Set to null or a valid driver ID if available
      },
    });

    return res.status(201).json({
      message: 'Delivery created successfully',
      delivery,
    });
  } catch (err: any) {
    console.error('Delivery creation failed:', err);

    return res.status(400).json({
      message: 'Failed to create delivery',
      error: err?.errors || err?.message || 'Unknown error',
    });
  }
}

const updateDeliverySchema = z.object({
  status: z.enum([
    'PENDING',
    'ASSIGNED',
    'PICKED_UP',
    'IN_TRANSIT',
    'AT_WAREHOUSE',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'FAILED',
    'RETURNED',
  ]).optional(),
  proofOfDelivery: z.string().optional(),
});

export async function updateDelivery(req: Request, res: Response) {
  const { id } = req.params;

  try {
    const data = updateDeliverySchema.parse(req.body);

    // Check if delivery exists
    const existing = await prisma.delivery.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Delivery not found' });
    }

    // Update delivery
    const updatedDelivery = await prisma.delivery.update({
      where: { id },
      data: {
        status: data.status,
        proofOfDelivery: data.proofOfDelivery,
      },
    });
    return res.status(200).json({
      message: 'Delivery updated successfully',
      delivery: updatedDelivery,
    });
  } catch (err: any) {
    console.error('Error updating delivery:', err);
    return res.status(400).json({
      message: 'Failed to update delivery',
      error: err?.errors || err?.message || 'Unknown error',
    });
  }
}



export const deleteDelivery = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const delivery = await prisma.delivery.delete({
      where: { id },
    });

    res.status(200).json(delivery);
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const getAssignedDeliveries = async (req: Request, res: Response) => {
  const { driverId, vehicleId } = req.params;
  try {
    const getVehicleDriveId = await prisma.vehicleDriver.findUnique({
      where: {
        vehicleId_driverId: {
          vehicleId: vehicleId,
          driverId: driverId
        }
      }
    });
    if (!getVehicleDriveId) {
      return res.status(404).json({ message: 'Driver not found' })
    }
    // count number of deliveries with ASSIGNED status
    const assignedDeliveries = await prisma.delivery.count({
      where: {
        vehicleDriverId: getVehicleDriveId.id,
        status: 'ASSIGNED'
      }
    })
    res.status(200).json({ assignedDeliveries })
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Internal server error' });

  }
}

// get all deliveries includes orders

export const getAllDeliveries = async (req: Request, res: Response) => {
  const warehouseId = req?.user?.warehouseId;
  const role = req?.user?.userType;
  try {
    const partnerId = req?.user?.partner?.id;
    const deliveries = await prisma.delivery.findMany({
      where: {
        order: {
          originWarehouseId: warehouseId && role === "PARTNER_STAFF" ? warehouseId : undefined,
          partner: {
            id: partnerId,
          },
        },
      },
      include: {
        order: {
          include: {
            partner: true,
          },
        },
        destinationWarehouse: {
          select: {
            name: true,
          },
        },
        originWarehouse: {
          select: {
            name: true,
          },
        },
      },
    });
    const newDeliveries = deliveries.map((delivery) => {
      return {
        id: delivery.id,
        orderId: delivery.orderId,
        deliveryNumber: delivery.deliveryNumber,
        recipientName: delivery.order.recipientName,
        deliveryType: delivery.order.deliveryType,
        status: delivery.status,
        originWarehouseName: delivery.originWarehouse.name,
        destinationWarehouseName: delivery?.destinationWarehouse?.name,
        createdAt: delivery.createdAt,
      };
    });
    res.status(200).json(newDeliveries);
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};


export async function getDelivery(req: Request, res: Response) {
  const { id } = req.params;
  const warehouseId = req?.user?.warehouseId;
  const role = req?.user?.userType;
  try {
    const partnerId = req?.user?.partner?.id;
    const deliveries = await prisma.delivery.findMany({
      where: {
        order: {
          originWarehouseId: warehouseId && role === "PARTNER_STAFF" ? warehouseId : undefined,
          partner: {
            id: partnerId,
          },
          deliveries: {
            some: {
              id: id,
            },
          }
        },
      },
      include: {
        order: {
          include: {
            partner: true,
          },
        },
        destinationWarehouse: {
          select: {
            name: true,
          },
        },
        originWarehouse: {
          select: {
            name: true,
          },
        },
      },
    });
    const newDeliveries = deliveries.map((delivery) => {
      return {
        id: delivery.id,
        orderId: delivery.orderId,
        deliveryNumber: delivery.deliveryNumber,
        recipientName: delivery.order.recipientName,
        deliveryType: delivery.order.deliveryType,
        status: delivery.status,
        originWarehouseName: delivery.originWarehouse.name,
        destinationWarehouseName: delivery?.destinationWarehouse?.name,
        createdAt: delivery.createdAt,
      };
    });
    res.status(200).json(newDeliveries);
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
}
// get order through delivery with its cordinates
export const getOrderDeliveryCoordinates = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const delivery = await prisma.delivery.findUnique({
      where: {
        id: id,
        trackingEvents: {
          some: {
            eventType: 'LEFT_WAREHOUSE'
          }
        }
      },
      include: {
        order: {
          include: {
            originWarehouse: {
              select: {
                id: true,
                name: true,
                latitude: true,
                longitude: true,
              },
            },
            destinationWarehouse: {
              select: {
                id: true,
                name: true,
                latitude: true,
                longitude: true,
              },
            },
          },
        },
        trackingEvents: {
          orderBy: {
            createdAt: "desc",
          },
          select: {
            locationLat: true,
            locationLng: true
          }
        },
      },
    });
    if (!delivery) {
      const delivery = await prisma.delivery.findUnique({
        where: {
          id: id,
        },
        include: {
          order: {
            include: {
              originWarehouse: {
                select: {
                  id: true,
                  name: true,
                  latitude: true,
                  longitude: true,
                },
              },
              destinationWarehouse: {
                select: {
                  id: true,
                  name: true,
                  latitude: true,
                  longitude: true,
                },
              },
            },
          },
          trackingEvents: {
            orderBy: {
              createdAt: "desc",
            },
            select: {
              locationLat: true,
              locationLng: true
            }
          },
        },
      });
      if (!delivery) {
        return res.status(404).json({ message: "Delivery not found" });
      }

      const newDelivery = {
        originWarehouse: {
          id: delivery.order.originWarehouse.id,
          name: delivery.order.originWarehouse.name,
          latitude: delivery.order.originWarehouse.latitude,
          longitude: delivery.order.originWarehouse.longitude,
        },
        destinationWarehouse: {
          id: delivery?.order?.destinationWarehouse?.id,
          name: delivery?.order?.destinationWarehouse?.name,
          latitude: delivery?.order?.destinationWarehouse?.latitude,
          longitude: delivery?.order?.destinationWarehouse?.longitude,
        }
      }
      return res.status(200).json(newDelivery);

    }

    const newDeliveries = {
      originWarehouse: {
        id: delivery.order.originWarehouse.id,
        name: delivery.order.originWarehouse.name,
        latitude: delivery.order.originWarehouse.latitude,
        longitude: delivery.order.originWarehouse.longitude,
      },
      destinationWarehouse: {
        id: delivery?.order?.destinationWarehouse?.id,
        name: delivery?.order?.destinationWarehouse?.name,
        latitude: delivery?.order?.destinationWarehouse?.latitude,
        longitude: delivery?.order?.destinationWarehouse?.longitude,
      },
      // get only first event
      trackingEvents: {
        latitude: delivery.trackingEvents[0].locationLat,
        longitude: delivery.trackingEvents[0].locationLng,
      },
    };
    res.status(200).json(newDeliveries);
  } catch (err: any) {
    console.error(err);
  }
}


// trcking delivery by order id

export const getDeliveryByMobile = async (req: Request, res: Response) => {
  try {
    const orderId = req.params.orderId;
    if (!orderId) {
      return res.status(400).json({ message: "The Order is not existed" });
    }
    const delivery = await prisma.delivery.findFirst({
      where: {
        orderId: orderId.toString(),
      },
      select: {
        id: true,
        status: true,
        qrCode: true,
        trackingEvents: {
          orderBy: {
            createdAt: "desc",
          },
          select: {
            locationLat: true,
            locationLng: true,
            eventType: true,
            deliveryId: true,
            createdAt: true,
          }
        },
        vehicleDriver: {
          select: {
            vehicle: {
              select: {
                name: true,
                licensePlate: true,
              }
            },
            driver: {
              select: {
                user: {
                  select: {
                    firstName: true,
                    lastName: true,
                    email: true,
                    phone: true,
                  }
                }
              }
            }
          },
        }
      },
    });

    const newDelivery = {
        id: delivery?.id,
        status: delivery?.status,
        qrCode: delivery?.qrCode,
        trackingEvents: delivery?.trackingEvents[0],
        driver: delivery?.vehicleDriver.driver.user,
        vehicle: delivery?.vehicleDriver.vehicle,
      };
    res.status(200).json(newDelivery);
  } catch (err: any) {
    console.error(err);
  }
}

// get delivery assigned to driver

export const deliveriesAssignedToDriver = async(req: Request, res: Response) => {
  try{
    if(!req?.user && req?.user?.userType === "DRIVER"){
      return res.status(401).json({message: 'You`re not Authorized'});
    }

    const getAllDeiveries = await prisma.delivery.findMany(
      // with status of PICKED_UP or IN_TRANSIT
      {
        where: {
          status: {
            in: ["PICKED_UP", "IN_TRANSIT"],
          },
          vehicleDriver: {
            driver: {
              userId: req?.user?.id
            }
          }
        },
        select: {
          deliveryNumber: true,
          id: true,
          destinationWarehouse: {
            select: {
              name: true,
              address: true,
              city: true,
              contactPhone: true,
              latitude: true,
              longitude: true,
            }
          },
          originWarehouse: {
            select: {
              name: true,
              address: true,
              city: true,
              contactPhone: true,
              latitude: true,
              longitude: true,
            }
          },
          order: {
            select: {
              items: {
                select: {
                  packageName: true,
                  packagePicture: true,
                  pricingMethod: true,
                  weight: true,
                  quantity: true,
                  volume: true,
                }
              }
            }
          }
        }
      }
    );

    const deliveryResult =  getAllDeiveries.map((delivery) => {
      return {
        id: delivery.id,
        deliveryNumber: delivery.deliveryNumber,
        origin: {
          name: delivery.originWarehouse.name,
          address: delivery.originWarehouse.address,
          city: delivery.originWarehouse.city,
          contactPhone: delivery.originWarehouse.contactPhone,
          longitude: delivery.originWarehouse.longitude,
          latitude: delivery.originWarehouse.latitude,
        },
        destination: {
          name: delivery?.destinationWarehouse?.name,
          address: delivery?.destinationWarehouse?.address,
          city: delivery?.destinationWarehouse?.city,
          contactPhone: delivery?.destinationWarehouse?.contactPhone,
          longitude: delivery?.destinationWarehouse?.longitude,
          latitude: delivery?.destinationWarehouse?.latitude,
        },
        // change quantity to string
          items: delivery.order.items.map((item) => {
            return {
              packageName: item.packageName,
              packagePicture: item.packagePicture ? process.env.IMAGE_URL +'/'+ item.packagePicture : null,
              pricingMethod: item.pricingMethod,
              weight: item.weight,
              quantity: item?.quantity?.toString(),
              volume: item.volume,
            };
          })
      }
    });
    res.status(200).json(deliveryResult);
  }catch(err){
    console.log(err);
  }
}

// get all vehiclie assigned to driver

