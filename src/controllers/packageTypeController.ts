import { Response, Request } from "express";
import { z } from 'zod';
import prisma from "../lib/prisma";

const packagetypeSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
});

export async function createPackageType(req: Request, res: Response) {
  try {
    const { name, description } = packagetypeSchema.parse(req.body);
    // if exist
    const existedPackageType = await prisma.packageType.findFirst({
      where: {
        name,
      }
    });
    if(existedPackageType){
      return res.status(400).json({ message: "Package Type already exist" });
    }

    const packageType = await prisma.packageType.create({
      data: {
        name,
        description,
        isActive: true
      },
    });

    res.status(201).json(packageType);
  }catch(err){
    if(err instanceof z.ZodError){
      res.status(400).json({ message: err.errors[0] });
    }else{
      console.log(err);
      res.status(500).json({ message: "there is Server error" });
    }
  }
}

// get all active pachagetye

export const getAllPackageType = async (req: Request, res: Response) => {
  try {
    const packageType = await prisma.packageType.findMany({
      where: {
        isActive: true,
      },
    });
    const newPackage = packageType.map((packag) => {
      return {
        id: packag.id,
        name: packag.name,
        description: packag.description ?? '',
        isActive: packag.isActive,
        createdAt: packag.createdAt,
      }
    })
    res.status(200).json(newPackage);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "there is Server error" });
  }
}

// get all package-type-by-order

export const getAllPackageTypeByOrder = async (req: Request, res: Response) => {
  try {
    const orderId = req?.params?.id;
    // get orgin and destination from order
    const order = await prisma.order.findUnique({
      where: {
        id: orderId
      },
      select: {
        destinationWarehouseId: true,
        originWarehouseId: true,
      },
    });
   const packageType = await prisma.packageType.findMany({
  orderBy: {
    name: 'asc',
  },
  where: {
    isActive: true,
    priceRules: {
      some: {
        originWarehouseId: order?.originWarehouseId,
        destinationWarehouseId: order?.destinationWarehouseId,
        isActive: true,
      }
    }
  },
  include: {
    priceRules: {
      where: {
        originWarehouseId: order?.originWarehouseId,
        destinationWarehouseId: order?.destinationWarehouseId,
        isActive: true,
      }
    }
  }
});
    res.status(200).json(packageType);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "there is Server error" });
  }
}
// get all package type as admin


export const getAllPackageTypeAdmin = async (req: Request, res: Response) => {
  try {
    const packageType = await prisma.packageType.findMany();
    const newPackage = packageType.map((packag) => {
      return {
        id: packag.id,
        name: packag.name,
        description: packag.description ?? '',
        isActive: packag.isActive,
        createdAt: packag.createdAt,
      }
    })
    res.status(200).json(newPackage);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "there is Server error" });
  }
}

// update package type

export const updatePackageType = async (req: Request, res: Response) => {
  try {
    const { name, description,isActive } = packagetypeSchema.parse(req.body);
    const { id } = req.params;

    const packageType = await prisma.packageType.update({
      where: {
        id:id,
      },
      data: {
        name,
        description,
        isActive
      },
    });

    res.status(200).json(packageType);
  }catch(err){
    if(err instanceof z.ZodError){
      res.status(400).json({ message: err.errors[0] });
    }else{
      console.log(err);
      res.status(500).json({ message: "there is Server error" });
  }
}
}

// delete package type

export const deletePackageType = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const packageType = await prisma.packageType.update({
      where: {
        id:id,
      },
      data: {
        isActive: false
      },
    });

    res.status(200).json(packageType);
}catch(err){
    console.log(err);
    res.status(500).json({ message: "there is Server error" });
}
}