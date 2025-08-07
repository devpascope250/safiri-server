import { Response, Request } from "express";
import prisma from "../lib/prisma";
import { z } from 'zod';
import { PricingMethod } from "@prisma/client";

const pricingSchema = z.object({
    name: z.string(),
    description: z.string().optional(),
    packageTypeId: z.string(),
    originWarehouseId: z.string().optional(),
    destinationWarehouseId: z.string().optional(),
    pricingMethod: z.string(),
    basePrice: z.coerce.number(),
    pricePerKg: z.coerce.number().optional(),
    pricePerVolume: z.coerce.number().optional(),
    pricePerItem: z.coerce.number().optional(),
    minPrice: z.coerce.number(),
    maxPrice: z.number().optional(),
    isActive: z.boolean().optional(),
});

export const createPackagePricing = async (req: Request, res: Response) => {    
    try {
        const pricing = pricingSchema.parse(req.body);
        // check existed
        const existed = await prisma.priceRule.findFirst({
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

        const partnerId = req?.user?.partner?.id;
        if (!partnerId) {
            return res.status(400).json({ message: "You're not authorized to perform this action" });
        }

        await prisma.priceRule.create({
            data: {
                name: pricing.name,
                description: pricing.description,
                partnerId: partnerId,
                packageTypeId: pricing.packageTypeId,
                originWarehouseId: pricing.originWarehouseId,
                destinationWarehouseId: pricing.destinationWarehouseId,
                pricingMethod: pricing.pricingMethod as PricingMethod,
                basePrice: pricing.basePrice,
                pricePerKg: pricing.pricePerKg,
                pricePerVolume: pricing.pricePerVolume,
                pricePerItem: pricing.pricePerItem,
                minPrice: pricing.minPrice,
                maxPrice: pricing.maxPrice,
                isActive: pricing.isActive ?? true,
            }
        });

        res.status(201).json({ message: 'Created successfully' });
    } catch (error) {
        console.log(error);
         if(error instanceof z.ZodError){
            return res.status(400).json({ message: error.errors[0].message });
        }
        res.status(400).json({ message: "Invalid request" });
    }
}

// get all my pricing

export const getAllPackagePricing = async (req: Request, res: Response) => {
    try {
        const partnerId = req?.user?.partner?.id;
        if (!partnerId) {
            return res.status(400).json({ error: "Invalid request" });
        }
        const pricing = await prisma.priceRule.findMany({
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
            return {
                ...item,
                originWarehouseName: item.originWarehouse?.name,
                destinationWarehouseName: item.destinationWarehouse?.name,
            }
        })
        res.status(200).json(newPricing);
    } catch (error) {
       console.log(error);
       
        res.status(400).json({ message: "Invalid request" });
    }
};

// get pricing by only active

export const getActivePackagePricing = async (req: Request, res: Response) => {
    try {
        const partnerId = req?.user?.partner?.id;
        if (!partnerId) {
            return res.status(400).json({ error: "Invalid request" });
        }
        const pricing = await prisma.priceRule.findMany({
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
    } catch (error) {
        res.status(400).json({ error: "Invalid request" });
    }
}

// upadate package pricing

export const updatePackagePricing = async (req: Request, res: Response) => {
    try {
        const pricing = pricingSchema.parse(req.body);
        const partnerId = req?.user?.partner?.id;
        const { id } = req.params;
        if (!partnerId) {
            return res.status(400).json({ error: "Invalid request" });
        }
        await prisma.priceRule.update({
            where: {
                id: id
            },
            data: {
                name: pricing.name,
                description: pricing.description,
                packageTypeId: pricing.packageTypeId,
                originWarehouseId: pricing.originWarehouseId,
                destinationWarehouseId: pricing.destinationWarehouseId,
                pricingMethod: pricing.pricingMethod as PricingMethod,
                basePrice: pricing.basePrice,
                pricePerKg: pricing.pricePerKg,
                pricePerVolume: pricing.pricePerVolume,
                pricePerItem: pricing.pricePerItem,
                minPrice: pricing.minPrice,
                maxPrice: pricing.maxPrice,
                isActive: pricing.isActive ?? true,
            }
        });

        res.status(200).json({ message: 'Updated successfully' });
    } catch (err) {
        if(err instanceof z.ZodError) {
          return  res.status(400).json({ message: err.errors[0].message });
        }
        res.status(400).json({ message: "Invalid request" });
    }
}