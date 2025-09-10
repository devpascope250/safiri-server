import { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { z } from 'zod';
const warehouseSchema = z.object({
  name: z.string({ message: 'Name is required' }).min(1),
  address: z.string({ message: 'Address is required' }).min(1),
  city: z.string({ message: 'City is required' }).min(1),
  contactPhone: z.string()
    .min(10, { message: 'Contact phone must be at least 10 digits' })
    .regex(/^[0-9]+$/, { message: 'Contact phone must contain only numbers' }),
  latitude: z.union([
    z.number({ message: 'Latitude must be a number' }),
    z.string().transform((val) => parseFloat(val))
  ]).refine((val) => !isNaN(val), { message: 'Latitude must be a valid number' }),
  longitude: z.union([
    z.number({ message: 'Longitude must be a number' }),
    z.string().transform((val) => parseFloat(val))
  ]).refine((val) => !isNaN(val), { message: 'Longitude must be a valid number' }),
  isActive: z.boolean().optional()

});
export const getAllWarehouses = async (req: Request, res: Response) => {
  try {
    const warehouses = await prisma.warehouse.findMany({
      include: {
        geofence: true,
        partner: {
          select: {
            id: true,
          }
        }
      }
    });
    res.json(warehouses);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch Warehouses' });
  }
};

export const getAllWarehousesLocationsMobile = async (req: Request, res: Response) => {
  try {
    const warehouses = await prisma.priceRule.findMany({
      where: {
        isActive: true,
      },
      select:{
        id: true,
        pricingMethod: true,
        basePrice: true,
        pricePerItem: true,
        pricePerKg: true,
        pricePerVolume: true,
        minPrice: true,
        partnerId: true,
        isActive: true,

         originWarehouse: {
          select: {
            id: true,
            name: true,
            city: true,
            contactPhone: true,
            latitude: true,
            longitude: true,
            createdAt: true,
            address: true,
            partnerId: true,
          }
        },
        destinationWarehouse: {
          select: {
            id: true,
            name: true,
            city: true,
            contactPhone: true,
            latitude: true,
            longitude: true,
            createdAt: true,
            address: true,
            partnerId: true,
          }
        },
        partner: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
          }
        },
        packageType: {
          select: {
            id: true,
            name: true,
            description: true,
            createdAt: true,
          }
        } 
      },
    });
    res.json(warehouses);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch Warehouses' });
  }
}

export const createWarehouse = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.partner) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const { name, address, city, contactPhone, latitude, longitude, isActive } = warehouseSchema.parse(req.body);
    await prisma.warehouse.create({
      data: {
        partnerId: req.user.partner.id,
        name,
        address,
        city,
        contactPhone,
        latitude,
        longitude,
        isActive,
        geofence: {
          create: {
            latitude,
            longitude,
            radius: 1000,
          },
        }
      }
    });
    res.status(201).json({ message: 'Warehouse created successfully' });
  } catch (err) {
    console.log(err);
    if (err instanceof z.ZodError) {
      return res.status(400).json({ message: err.errors[0].message });
    }
    res.status(500).json({ error: 'Failed to create warehouse' });
  }
}

export const getWarehouseById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const warehouse = await prisma.warehouse.findUnique({
      where: { id: id },
      include: {
        geofence: true,
        partner: true
      }
    });
    res.json(warehouse);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch warehouse' });
  }
}

// get my warehouses
export const getMyWarehouses = async (req: Request, res: Response) => {
  try {
    const user = req.user;
    if(user?.userType === "ADMIN"){
      if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const warehouses = await prisma.warehouse.findMany({
      include: {
        partner: false,
        geofence: true
      }
    });
    res.json(warehouses);
    }else{
      if (!user || !user.partner) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const { id } = user.partner;
    const warehouses = await prisma.warehouse.findMany({
      where: { partnerId: id },
      include: {
        partner: false,
        geofence: true
      }
    });
    res.json(warehouses);
    }
    
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch warehouses' });
  }
}

export const getAllActiveWarehouses = async (req: Request, res: Response) => {
  try {
    const partnerId = req.user?.partner?.id;
    if (!partnerId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const warehouses = await prisma.warehouse.findMany({
      where: {
        isActive: true,
        partnerId: partnerId
      },
    });
    res.json(warehouses);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch Warehouses' });
  }
}

// update warehouse
export const updateWarehouseById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, address, city, contactPhone, latitude, longitude, isActive } = warehouseSchema.parse(req.body);
    const warehouse = await prisma.warehouse.update({
      where: { id: id },
      data: {
        name,
        address,
        city,
        contactPhone,
        latitude,
        longitude,
        isActive,
        geofence: {
          update: {
            latitude,
            longitude
          }
        }
      },
    });
    res.json(warehouse);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: error.errors[0].message });
    }
    res.status(500).json({ error: 'Failed to update warehouse' });
  }
}

// delete warehouse
export const deleteWarehouseById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await prisma.$transaction([
      prisma.geofence.deleteMany({ where: { warehouseId: id } }),
      prisma.warehouse.delete({ where: { id } })
    ]);

    res.json(result[1]); // Return the deleted warehouse
  } catch (error) {
    console.error('Delete warehouse error:', error);

    if (typeof error === 'object' && error !== null && 'code' in error && (error as any).code === 'P2025') { // Prisma's "Record not found" error
      return res.status(404).json({ error: 'Warehouse not found' });
    }

    res.status(500).json({
      error: 'Failed to delete warehouse',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}
// get incomming

export const getAllIncomming = async (req: Request, res: Response) => {
  try {
    const incomming = await prisma.warehouse.findMany({
      where: {
        partnerId: req.user?.partner?.id,
        incomingDeliveries: {
          every: {
            status: 'ASSIGNED'
          }
        }
      },
      include: {
        incomingDeliveries: {
          select: {
            deliveryNumber: true,
            orderId: true,
            order: {
              include: {
                deliveries: {
                  include: {
                    vehicleDriver: {
                      include: {
                        driver: {
                          select: {
                            user: {
                              select: {
                                firstName: true,
                                lastName: true,
                                phone: true
                              }
                            }
                          }
                        },
                        vehicle: {
                          select: {
                            licensePlate: true,
                            model: true,
                          }
                        }
                      }
                    }
                  }
                }
              }
            },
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
          },
        }
      }
    });
    res.json(incomming);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: 'Failed to fetch incomming' });
  }

}