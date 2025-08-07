import { Request, Response } from "express";
import prisma from "../lib/prisma";
import z from 'zod';
import { VehicleStatus, VehicleType } from "@prisma/client";
const vehicleSchema = z.object({
    name: z.string(),
    licensePlate: z.string(),
    vehicleType: z.string(),
    make: z.string(),
    model: z.string(),
    year: z.number(),
    color: z.string(),
    capacity: z.coerce.number(),
    status: z.string(),
    isActive: z.boolean(),
});

// get all vehicles
export const getAllVehicles = async (req: Request, res: Response) => {
    try {
        const partnerId = req?.user?.partner?.id?.toString();
        if (!partnerId) {
            return res.status(400).json({ message: "Missing required user or partner information." });
        }
        const vehicles = await prisma.vehicle.findMany({
            where: {
                partnerId
            }
        });
        res.status(200).json(vehicles);
    } catch (err) {
        res.status(500).json({ message: err });
    }
}
export const createVehicle = async (req: Request, res: Response) => {
    try {
        const { name, licensePlate, vehicleType, make, model, year, color, capacity, status, isActive } = vehicleSchema.parse(req.body);
        // if plat number exist
        const existingVehicle = await prisma.vehicle.findUnique({
            where: {
                licensePlate: licensePlate
            }
        });
        if (existingVehicle) {
            return res.status(400).json({ message: "Vehicle with this license plate already exists." })
        }
        const partnerId = req?.user?.partner?.id?.toString();
        const addedById = req.user?.id;

        if (!partnerId || !addedById) {
            return res.status(400).json({ message: "Missing required user or partner information." });
        }

        const vehicle = await prisma.vehicle.create({
            data: {
                partnerId,
                name,
                licensePlate,
                vehicleType: vehicleType as VehicleType,
                make,
                model,
                year,
                color,
                capacity,
                status: status as VehicleStatus,
                isActive,
                addedById
            }
        });
        res.status(201).json(vehicle);
    } catch (err) {
        if (err instanceof z.ZodError) {
            res.status(400).json({ message: err.errors[0].message })
        }
        res.status(500).json({ message: err });
    }

}

// update vehicle
export const updateVehicle = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { name, licensePlate, vehicleType, make, model, year, color, capacity, status, isActive } = vehicleSchema.parse(req.body);
        const partnerId = req?.user?.partner?.id?.toString();
        if (!partnerId) {
            return res.status(400).json({ message: "Missing required user or partner information." });
        }
        // if plat number exist not on id
        const existingVehicle = await prisma.vehicle.findUnique({
            where: {
                licensePlate: licensePlate
            }
        });
        if (existingVehicle && existingVehicle.id !== id) {
            return res.status(400).json({ message: "Vehicle with this license plate already exists." })
        }
        const vehicle = await prisma.vehicle.update({
            where: {
                id: id
            },
            data: {
                partnerId,
                name,
                licensePlate,
                vehicleType: vehicleType as VehicleType,
                make,
                model,
                year,
                color,
                capacity,
                status: status as VehicleStatus,
                isActive
            }
        });
        res.status(200).json(vehicle);
    } catch (err) {
        console.log(err);

        if (err instanceof z.ZodError) {
            res.status(400).json({ message: err.errors[0].message })
        }
        res.status(500).json({ message: err });
    }
}

// delete vehicle

export const deleteVehicle = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const partnerId = req?.user?.partner?.id?.toString();
        if (!partnerId) {
            return res.status(400).json({ message: "Missing required user or partner information." });
        }
        const vehicle = await prisma.vehicle.delete({
            where: {
                id: id
            }
        });
        res.status(200).json(vehicle);
    } catch (err) {
        res.status(500).json({ message: err });
    }
}

// get all vehicle with drivers

export const getAllVehicleDrivers = async (req: Request, res: Response) => {
    try {
        const partnerId = req?.user?.partner?.id?.toString();
        if (!partnerId) {
            return res.status(400).json({ message: "Missing required user or partner information." });
        }
        const vehicles = await prisma.vehicle.findMany({
            where: {
                partnerId,
            },
            include: {
                drivers: {
                    where:{
                        isActive: true
                    },
                    include: {
                        driver: {
                            include: {
                                user: true
                            }
                        }
                    }
                }
            }
        });
        const newVehicles = vehicles.map(vehicle => {
            return {
                ...vehicle,
                drivers: vehicle.drivers.map(driver => {
                    return {
                        assignedVehicleId: driver.id,
                        id: driver.driver.id,
                        firstName: driver.driver.user.firstName,
                        lastName: driver.driver.user.lastName,
                        licenseNumber: driver.driver.licenseNumber
                    }
                })
            }
        })
        res.status(200).json(newVehicles);
    } catch (err) {
        res.status(500).json({ message: err });
    }
}