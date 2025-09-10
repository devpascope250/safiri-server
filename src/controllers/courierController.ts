import { Response, Request } from "express";
import z from "zod";
import { VehicleType, VehicleStatus, ServiceType, OrderType } from "@prisma/client";
import redis from '../lib/redisCaches';
import prisma from "../lib/prisma";
const recordVehicleSchema = z.object({
    name: z.string({ message: "Name is required" }),
    licensePlate: z.string({ message: "License plate is required" }),
    // vehicle type as enum
    vehicleType: z.nativeEnum(VehicleType),
    make: z.string().nullable().optional(),
    model: z.string().nullable().optional(),
    year: z.number().nullable().optional(),
    color: z.string().nullable().optional(),
    capacity: z.number().nullable().optional(),
    status: z.nativeEnum(VehicleStatus),
});

const courierRecordPricingTableSchema = z.object({
    serviceType: z.nativeEnum(ServiceType),
    baseFare: z.number({ message: "Base fare is required" }),
    perKmRate: z.number({ message: "Per km rate is required" }),
    perMinuteRate: z.number({ message: "Per minute rate is required" }),
    minimumFare: z.number().nullable().optional(),
    minimumKg: z.number().nullable().optional(),
    maximumKg: z.number().nullable().optional(),
    perPassengerRate: z.number().nullable().optional(),
    maximumPassengers: z.number().nullable().optional(),
});

export const courierRecordVehicle = async (req: Request, res: Response) => {
    try {
        if (!req?.user || req?.user?.userType !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const { name, licensePlate, vehicleType, make, model, year, color, capacity, status } = recordVehicleSchema.parse(req.body);
        // check if vehicle already exists
        const vehicle = await prisma.vehicle.findUnique({
            where: {
                licensePlate: licensePlate,
            },
        });
        if (vehicle) {
            return res.status(400).json({ message: "Vehicle already exists" });
        }

        const existVeh = await prisma.vehicle.findFirst({
            where: {
                addedById: req?.user?.id,
                courierId: req?.user?.id
            },
        });
        if (existVeh) {
            return res.status(400).json({ message: "You Already have a vehicle" });
        }

        await prisma.vehicle.create({
            data: {
                name: name,
                licensePlate: licensePlate,
                vehicleType: vehicleType,
                make: make,
                model: model,
                year: year,
                color: color,
                capacity: capacity,
                status: status,
                addedById: req?.user?.id,
                courierId: req?.user?.id,
            },
        })
        res.status(200).json({ message: "Vehicle added successfully" });
    } catch (err) {
        if (err instanceof z.ZodError) {
            return res.status(400).json({ message: err.errors[0].message });
        }
        res.status(500).json({ message: "Internal server error" });
    }
}

export const courierGetVehicle = async (req: Request, res: Response) => {
    try {
        if (!req?.user || req?.user?.userType !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const vehicles = await prisma.vehicle.findFirst({
            // where addedBy and courierId equal to req.user.id
            where: {
                addedById: req.user?.id,
                courierId: req.user?.id
            }
        });
        const newVehi = {
            id: vehicles?.id,
            name: vehicles?.name,
            licensePlate: vehicles?.licensePlate,
            vehicleType: vehicles?.vehicleType,
            make: vehicles?.make,
            model: vehicles?.model,
            year: vehicles?.year,
            color: vehicles?.color,
            capacity: vehicles?.capacity ? parseInt(vehicles.capacity.toString()) : null,
            status: vehicles?.status,
        };
        console.log(vehicles);
        res.status(200).json(newVehi);
    } catch (err) {
        res.status(500).json({ message: "Internal server error" });
    }
}

// update vehicle
export const courierUpdateVehicle = async (req: Request, res: Response) => {
    try {
        if (!req?.user || req?.user?.userType !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const { name, licensePlate, vehicleType, make, model, year, color, capacity, status } = recordVehicleSchema.parse(req.body);
        const { vehicleId } = req?.params;

        // Check if licensePlate exists on other vehicles EXCEPT the current vehicleId
        const existingVehicle = await prisma.vehicle.findFirst({
            where: {
                licensePlate: licensePlate,
                id: { not: vehicleId } // Use `not` operator inside the field
            }
        });

        if (existingVehicle) {
            return res.status(400).json({ message: 'License plate already registered to another vehicle' });
        }

        // check if vehicle exists
        const vehicle = await prisma.vehicle.findUnique({
            where: {
                id: vehicleId
            },
        });
        if (!vehicle) {
            return res.status(400).json({ message: "Vehicle does not exist" });
        }

        await prisma.vehicle.update({
            where: {
                courierId: req?.user?.id,
            },
            data: {
                name: name,
                licensePlate: licensePlate,
                vehicleType: vehicleType,
                make: make,
                model: model,
                year: year,
                color: color,
                capacity: capacity,
                status: status,
            }

        });

        res.status(200).json({ message: "Vehicle updated successfully" });
    } catch (err) {
        if (err instanceof z.ZodError) {
            return res.status(400).json({ message: err.errors[0].message });
        }
        res.status(500).json({ message: "Internal server error" });
    }
}



// create courier pricing

export const courierCreatePricing = async (req: Request, res: Response) => {
    try {
        if (!req?.user || req?.user?.userType !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const { serviceType, baseFare, perKmRate, perMinuteRate, minimumFare, minimumKg, maximumKg, perPassengerRate, maximumPassengers } = courierRecordPricingTableSchema.parse(req.body);
        // check if orderCode exists
        const pricing = await prisma.courierPricingTable.findUnique({
            where: {
                courierId: req?.user?.id,
                // serviceType: serviceType,
            },
        });
        if (pricing) {
            return res.status(400).json({ message: "Pricing already exists" });
        }

        await prisma.courierPricingTable.create({
            data: {
                courierId: req?.user?.id,
                serviceType: serviceType,
                baseFare: baseFare,
                perKmRate: perKmRate,
                perMinuteRate: perMinuteRate,
                minimumFare: minimumFare,
                minimumKg: minimumKg,
                maximumKg: maximumKg,
                maximumPassengers: maximumPassengers,
                perPassengerRate: perPassengerRate
            }
        });
        res.status(200).json({ message: "Pricing created successfully" });
    } catch (err) {
        if (err instanceof z.ZodError) {
            return res.status(400).json({ message: err.errors[0].message });
        }
        res.status(500).json({ message: "Internal server error" });
    }

}

// update courier pricing
export const courierUpdatePricing = async (req: Request, res: Response) => {
    try {
        if (!req?.user || req?.user?.userType !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const { serviceType, baseFare, perKmRate, perMinuteRate, minimumFare, minimumKg, maximumKg, perPassengerRate, maximumPassengers } = courierRecordPricingTableSchema.parse(req.body);
        const { pricingId } = req?.params;

        // check if pricing exists
        const pricing = await prisma.courierPricingTable.findUnique({
            where: {
                id: pricingId
            },
        });
        if (!pricing) {
            return res.status(400).json({ message: "Pricing does not exist" });
        }
        await prisma.courierPricingTable.update({
            where: {
                id: pricingId,
                courierId: req?.user?.id,
            },
            data: {
                serviceType: serviceType,
                baseFare: baseFare,
                perKmRate: perKmRate,
                perMinuteRate: perMinuteRate,
                minimumFare: minimumFare,
                minimumKg: minimumKg,
                maximumKg: maximumKg,
                perPassengerRate: perPassengerRate,
                maximumPassengers: maximumPassengers
            }
        });
        res.status(200).json({ message: "Pricing updated successfully" });
    } catch (err) {
        if (err instanceof z.ZodError) {
            return res.status(400).json({ message: err.errors[0].message });
        }
        res.status(500).json({ message: "Internal server error" });
    }
}

// fetch my pricing

export const courierFetchPricing = async (req: Request, res: Response) => {
    try {
        if (!req?.user || req?.user?.userType !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const pricing = await prisma.courierPricingTable.findFirst({
            where: {
                courierId: req?.user?.id,
            },
        });

        const newPricing = {
            id: pricing?.id,
            serviceType: pricing?.serviceType,
            baseFare: pricing?.baseFare ? parseInt(pricing.baseFare.toString()) : null,
            perKmRate: pricing?.perKmRate ? parseInt(pricing.perKmRate.toString()) : null,
            perMinuteRate: pricing?.perMinuteRate ? parseInt(pricing.perMinuteRate.toString()) : null,
            minimumFare: pricing?.minimumFare ? parseInt(pricing.minimumFare.toString()) : null,
            minimumKg: pricing?.minimumKg ? parseInt(pricing.minimumKg.toString()) : null,
            maximumKg: pricing?.maximumKg ? parseInt(pricing.maximumKg.toString()) : null,
            perPassengerRate: pricing?.perPassengerRate ? parseInt(pricing?.perPassengerRate.toString()) : null,
            maximumPassengers: pricing?.maximumPassengers ? parseInt(pricing.maximumPassengers.toString()) : null,
        }
        res.status(200).json(newPricing);
    } catch (err) {
        res.status(500).json({ message: "Internal server error" });
    }
}

// fetch all all courier orders
export const courierFetchOrders = async (req: Request, res: Response) => {
    try {
        if (!req?.user || req?.user?.userType !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const orders = await prisma.courierOrders.findMany({
            where: {
                status: "DELIVERED",
                courierPricing: {
                    courierId: req?.user?.id,
                },
            },
            take: 3, // limit to 3 orders
            include: {
                courierPricing: true,
                courierOrderAddress: true,
            }
        });

        const newOrder = orders.map((order) => {
            return {
                id: order.id,
                orderCode: order.orderCode,
                totalAmount: order.totalAmount,
                origin: order.courierOrderAddress.originName,
                destination: order.courierOrderAddress.destinationName,
            }
        })
        res.status(200).json(newOrder);
    } catch (err) {
        res.status(500).json({ message: "Internal server error" });
    }
}



// get all couriers by nearby
export const courierFetchNearbyRiders = async (req: Request, res: Response) => {
    const { lat, lng, serviceType } = req.query;
    try {
        // Authentication check
        if (!req.user || req.user.userType !== "CLIENT") {
            return res.status(401).json({ message: "Unauthorized" });
        }

        // Input validation
        if (!lat || !lng || !serviceType) {
            return res.status(400).json({ message: "Missing required parameters" });
        }

        // Get all couriers within 5km radius (now returns full location data)
        const nearbyCouriers = await redis.findNearbyRiders(Number(lng), Number(lat), 3, true );
        if(nearbyCouriers.length === 0){
            return res.status(404).json({ message: "No nearby couriers found" });
        }
        
        // Extract just the courier IDs for the database query
        const courierIds = nearbyCouriers.map(courier => courier.member);
    
        // Single query to get all matching couriers
        const filteredCouriers = await prisma.courierPricingTable.findMany({
            where: {
                OR: [
                    {serviceType: serviceType as ServiceType},
                    {serviceType: "BOTH"}
                ],
                courierId: { in: courierIds },
            },
            include: {
                courier: {
                    include: {
                        courierVehicle: true,
                    }
                }
            },
            take: 15, // limit to 15 couriers
        });

           
        // Merge Redis location data with database details
        const results = filteredCouriers.map((courier) => {
            // Find the corresponding location data from Redis results
            const locationData = nearbyCouriers.find(nc => nc.member === courier.courierId);

            return {
                courier: {
                    id: courier.courier.id,
                    firstName: courier.courier.firstName,
                    lastName: courier.courier.lastName,
                    phone: courier.courier.phone,
                    distance: locationData?.distance, // Include distance in km
                    coordinates: locationData?.coordinates, // Include location
                    eta: locationData?.eta?.taxi, // Include ETA in seconds
                },
                vehicle: {
                    id: courier.courier.courierVehicle?.id,
                    name: courier.courier.courierVehicle?.name,
                    vehicleType: courier.courier.courierVehicle?.vehicleType,
                    licensePlate: courier.courier.courierVehicle?.licensePlate,
                    color: courier.courier.courierVehicle?.color,
                },
                serviceType: courier.serviceType,
                baseFare: courier.baseFare ? parseInt(courier.baseFare.toString()) : null,
                perKmRate: courier.perKmRate ? parseInt(courier.perKmRate.toString()) : null,
                perMinuteRate: courier.perMinuteRate ? parseInt(courier.perMinuteRate.toString()) : null,
                minimumFare: courier.minimumFare ? parseInt(courier.minimumFare.toString()) : null,
                minimumKg: courier.minimumKg ? parseInt(courier.minimumKg.toString()) : null,
                maximumKg: courier.maximumKg ? parseInt(courier.maximumKg.toString()) : null,
                perPassengerRate: courier.perPassengerRate ? parseInt(courier.perPassengerRate.toString()) : null,
                maximumPassengers: courier.maximumPassengers ? parseInt(courier.maximumPassengers.toString()) : null,
            };
        });

        // Sort by distance (closest first) since Prisma findMany doesn't maintain Redis order
        results.sort((a, b) => (a.courier.distance || Infinity) - (b.courier.distance || Infinity));
         console.log('founded ',nearbyCouriers);
        res.status(200).json(results);
    } catch (err) {
        console.error("Error fetching nearby riders:", err);
        res.status(500).json({ message: "Internal server error" });
    }
}

// enable location

export const courierEnableLocations = async (req: Request, res: Response) => {
    try {
        // Authentication check
        if (!req.user || req.user.userType !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const { lat, lng } = req.params;

        console.log('enable locations',{ lat, lng });
        
        const { type } = req.query;
        if (!lat || !lng) {
            return res.status(400).json({ message: "Missing required parameters" });
        }

        if (isNaN(Number(lat)) || isNaN(Number(lng))) {
            return res.status(400).json({ message: "Invalid coordinates" });
        }

        const courierId = req.user.id;

        // Use transaction for atomic operations
        const result = await prisma.$transaction(async (prisma) => {
            const vehicle = await prisma.vehicle.findUnique({
                where: { courierId },
                select: { status: true }
            });

            if (!vehicle) {
                throw new Error("Vehicle not found");
            }

            const newStatus = vehicle.status === "AVAILABLE"
                ? "OUT_OF_SERVICE"
                : "AVAILABLE";

            if (type !== "UPDATE") {
                await prisma.vehicle.update({
                    where: { courierId },
                    data: { status: newStatus }
                });
            }

            return newStatus === "AVAILABLE";
        });

        // Handle Redis based on transaction result
        if (result) {
            await redis.geoAddRiderLocation(courierId, Number(lng), Number(lat));
        } else {
            await redis.removeRiderLocation(courierId);
        }

        res.status(200).json({ status: result });

    } catch (err) {
        console.error("Error enabling location:", err);
        const message = err instanceof Error ? err.message : "Internal server error";
        res.status(500).json({ message });
    }
}

// get location status

export const courierLocationStatus = async (req: Request, res: Response) => {
    try {

        if (!req.user || req.user.userType !== "CARRIER") {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const courierId = req.user.id;

        // Verify Redis connection
        if (!await redis.healthCheck()) {
            console.error('Redis connection failed');
            throw new Error('Redis unavailable');
        }

        // Check location
        const hasLocation = await redis.existRiderLocation(courierId);

        // // Get current status
        // const vehicle = await prisma.vehicle.findUnique({
        //     where: { courierId },
        //     select: { status: true }
        // });

        // // Update logic
        // if (!hasLocation) {
        //     if (vehicle?.status === "AVAILABLE") {
        //         console.log('Updating to OUT_OF_SERVICE');
        //         await prisma.vehicle.update({
        //             where: { courierId },
        //             data: { status: "OUT_OF_SERVICE" }
        //         });
        //     }
        // } else {
        //     console.log('Updating to AVAILABLE');
        //     await prisma.vehicle.update({
        //         where: { courierId },
        //         data: { status: "AVAILABLE" }
        //     });
        // }

        return res.status(200).json({
            status: hasLocation
        });

    } catch (err) {
        console.error('Endpoint error:', err);
        return res.status(500).json({
            message: "Internal server error",
            error: err instanceof Error ? err.message : String(err)
        });
    }
}

// get all

export const courierFetchAllRiders = async(req: Request, res: Response) => {
    try {
        const riders = await redis.getAllRidersLocation();
        res.status(200).json(riders);
    } catch (err) {
        console.error("Error fetching all riders:", err);
        res.status(500).json({ message: "Internal server error" });
    }
}

// get nearby riders

export const courierAFetchNearbyRiders = async (req: Request, res: Response) => {
    try {
        const { lat, lng } = req.params;
        const riders = await redis.findNearbyRiders(Number(lng), Number(lat), 3);
        const newRiders = riders.map((rider) => {
            const destination = {
                lat: rider.coordinates.latitude,
                lng: rider.coordinates.longitude
            };
            const pickup = {
                lat: Number(lat),
                lng: Number(lng)
            };
            return {
                coordinates: rider.coordinates,
                distance: redis.calculateExactDistance(pickup,destination),
                member: rider.member
            }
        });
        res.status(200).json(riders);
    } catch (err) {
        console.error("Error fetching nearby riders:", err);
    }
}