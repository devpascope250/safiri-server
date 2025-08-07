import prisma from "../lib/prisma";
import { Request, Response } from "express";
import { z } from "zod"
import { hashPassword } from "../utils/auth";
import { DriverStatus, UserType } from "@prisma/client";
import { cleanupUploadedFiles, deleteImage, imageFileExists } from "../utils/paths";
import { getIO } from "../sockets/socketService";

const DriverSchema = z.object({
    firstName: z.string(),
    lastName: z.string(),
    email: z.string().email(),
    phone: z.string().length(10),
    licenseNumber: z.string(),
    licenseExpiry: z.string(),
    status: z.string(),
    isActive: z.string().optional(),
    vehicleId: z.string().optional(),
});


// get drivers

export const getDrivers = async (req: Request, res: Response) => {
    const partnerId = req?.user?.partner?.id;
    if (!partnerId) {
        return res.status(400).json({ message: 'Missing required partner information.' });
    }
    try {
        const drivers = await prisma.driver.findMany({
            where: {
                partnerId,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        phone: true,
                        profilePicture: true,
                        isActive: true,
                    }
                },
                vehicleAssignments: {
                    include: {
                        vehicle: {
                            select: {
                                id: true,
                                make: true,
                                name: true,
                                licensePlate: true,
                                model: true,

                            }
                        }
                    }
                }
            }
        });
        const newDriver = drivers.map((driver) => {
            return {
                id: driver.id,
                firstName: driver.user.firstName,
                lastName: driver.user.lastName,
                email: driver.user.email,
                phone: driver.user.phone,
                profilePicture: driver.user.profilePicture ? `${process.env.BACKEND_URL}/images/${driver.user.profilePicture}` : '',
                licenseNumber: driver.licenseNumber,
                // to date without time
                licenseExpiry: driver.licenseExpiry?.toISOString().split('T')[0],
                status: driver.status,
                isActive: driver.isActive,
                vehicles: driver.vehicleAssignments.map((vehicleAssignment) => {
                    return {
                        assignedVehicleId: vehicleAssignment.id,
                        make: vehicleAssignment.vehicle.make,
                        name: vehicleAssignment.vehicle.name,
                        licensePlate: vehicleAssignment.vehicle.licensePlate,
                        model: vehicleAssignment.vehicle.model,
                        isActive: vehicleAssignment.isActive,
                    }
                })
            }
        })
        res.status(200).json(newDriver);
    } catch (err) {
        res.status(500).json({ message: 'Error fetching drivers' });
    }
}

export const createDriver = async (req: Request, res: Response) => {

    const files = req.files as {
        profilePicture?: Express.Multer.File[];
    };
    const profilePicPath = files?.profilePicture?.[0]?.filename ?? undefined;
    const { firstName, lastName, email, phone, licenseNumber, licenseExpiry, status, vehicleId, isActive } = DriverSchema.parse(req.body);
    // if email exist
    const emailExist = await prisma.user.findUnique({
        where: {
            email,
        },
    });
    if (emailExist) {
        cleanupUploadedFiles(files);
        return res.status(400).json({ message: 'Email already exist for other driver or user' });
    }
    // license exist
    const licenseExist = await prisma.driver.findFirst({
        where: {
            licenseNumber
        },
    });
    if (licenseExist) {
        cleanupUploadedFiles(files);
        return res.status(400).json({ message: 'License number already exist for other driver' });
    }
    const formattedLicenseExpiry = new Date(licenseExpiry).toISOString();
    try {
        const password = await hashPassword('1234567890');
        const partnerId = req?.user?.partner?.id;
        const addedById = req?.user?.id;

        if (!partnerId || !addedById) {
            cleanupUploadedFiles(files);
            return res.status(400).json({ message: 'Missing required user or partner information.' });
        }

        await prisma.$transaction(async (tx) => {
            const driver = await tx.user.create({
                data: {
                    firstName,
                    lastName,
                    email,
                    phone,
                    password,
                    partnerId,
                    userType: 'DRIVER' as UserType,
                    profilePicture: profilePicPath,
                },
            });
            const drv = await tx.driver.create({
                data: {
                    partnerId,
                    userId: driver.id,
                    licenseNumber,
                    licenseExpiry: formattedLicenseExpiry,
                    status: status as DriverStatus,
                    isActive: isActive === "true" ? true : false,
                    addedById,
                },
            });
            // if (vehicleId) {
            await tx.vehicleDriver.create({
                data: {
                    driverId: drv.id,
                    vehicleId: vehicleId!,
                    approvedById: addedById
                },
            })
            // }
        });

        res.status(201).json({ message: 'Driver created successfully' });
    } catch (err) {
        cleanupUploadedFiles(files);
        if (err instanceof z.ZodError) {
            res.status(400).json({ message: err.errors[0].message });
        } else {
            res.status(500).json({ message: 'Internal server error' });
        }
    }
}

// update driver

export const updateDriver = async (req: Request, res: Response) => {
    const files = req.files as {
        profilePicture?: Express.Multer.File[];
    };
    const profilePicPath = files?.profilePicture?.[0]?.filename ?? undefined;
    const { id } = req.params;
    const { firstName, lastName, email, phone, licenseNumber, licenseExpiry, status, isActive } = DriverSchema.parse(req.body);
    try {
        // if email exist
        const emailExist = await prisma.user.findUnique({
            where: {
                email,
            },
        });
        if (emailExist && emailExist.id !== id) {
            cleanupUploadedFiles(files);
            return res.status(400).json({ message: 'Email already exist for other driver or user' });
        }
        const formattedLicenseExpiry = new Date(licenseExpiry).toISOString();

        await prisma.$transaction(async (tx) => {
            const driver = await tx.user.update({
                where: {
                    id,
                },
                data: {
                    firstName,
                    lastName,
                    email,
                    phone,
                    profilePicture: profilePicPath
                },
            });
            await tx.driver.update({
                where: {
                    userId: id,
                },
                data: {
                    licenseNumber,
                    licenseExpiry: formattedLicenseExpiry,
                    status: status as DriverStatus,
                    isActive: isActive === "true" ? true : false,
                },
            });
        });
        res.status(200).json({ message: 'Driver updated successfully' });
    } catch (err) {
        cleanupUploadedFiles(files);
        if (err instanceof z.ZodError) {
            res.status(400).json({ message: err.errors[0].message });
        } else {
            res.status(500).json({ message: 'Internal server error' });
        }

    }
}


// delete driver
export const deleteDriver = async (req: Request, res: Response) => {
    const { id } = req.params;
    try {
        // get exist
        const getDriver = await prisma.user.findUnique({
            where: {
                id: id,
            },
            include: {
                driverProfile: true,
            }
        });

        await prisma.$transaction(async (tx) => {
            await tx.vehicleDriver.deleteMany({
                where: {
                    driverId: getDriver?.driverProfile?.id,
                }
            });
            await tx.driver.delete({
                where: {
                    userId: id,
                },
            });
            await tx.user.delete({
                where: {
                    id,
                },
            })
            if (getDriver?.profilePicture && imageFileExists(getDriver?.profilePicture)) {
                deleteImage(getDriver?.profilePicture);

            }
        });
        res.status(200).json({ message: 'Driver deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Error deleting driver' });
    }
}

export const StatusVehicleAssigned = async (req: Request, res: Response) => {
    const { assignedVehicleId } = req.body;
    try {
        const get_status = await prisma.vehicleDriver.findUnique({
            where: {
                id: assignedVehicleId,
            },
        });
        if (get_status?.isActive) {
            await prisma.vehicleDriver.update({
                where: {
                    id: assignedVehicleId,
                },
                data: {
                    isActive: false,
                },
            });
        } else {
            await prisma.vehicleDriver.update({
                where: {
                    id: assignedVehicleId,
                },
                data: {
                    isActive: true,
                }
            });
        }
        res.status(200).json({ message: 'Status updated successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Error updating status' });
    }

}


// assign vehicle to driver 
export const addVehicleToDriver = async (req: Request, res: Response) => {
    const { driverId, vehicleId } = req.body;
    // if exist
    const exist = await prisma.vehicleDriver.findFirst({
        where: {
            driverId,
            vehicleId,
        }
    });
    if (exist) {
        return res.status(400).json({ message: 'Vehicle already assigned to driver' });
    }
    try {
        const userId = req?.user?.id;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        const response = await prisma.vehicleDriver.create({
            data: {
                approvedById: userId,
                driverId,
                vehicleId,
                isActive: true
            }
        });
        // get vehicleDriver id include vehicle
        const vehicleDriver = await prisma.vehicleDriver.findUnique({
            where: {
                id: response.id,
            },
            include: {
                vehicle: true,
            }
        });
        res.status(200).json({
            assignedVehicleId: vehicleDriver?.id,
            make: vehicleDriver?.vehicle?.make,
            name: vehicleDriver?.vehicle?.name,
            licensePlate: vehicleDriver?.vehicle.licensePlate,
            model: vehicleDriver?.vehicle.model,
            isActive: vehicleDriver?.isActive,
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: 'Error assigning vehicle' });
    }
}


// get all assigned vehicles to driver

export const getVehicleAssignedToDriver = async (req: Request, res: Response) => {
    try {
        if (!req?.user && req?.user?.userType === "DRIVER") {
            return res.status(401).json({ message: 'You`re not Authorized' });
        }

        const getAllVehicles = await prisma.vehicle.findMany({
            where: {
                drivers: {
                    some: {
                        driver: {
                            userId: req?.user?.id,
                        }
                    }
                }
            },
            select: {
                id: true,
                licensePlate: true,
                name: true,
                make: true,
                model: true,
                year: true,
            }
        });

        res.status(200).json(getAllVehicles);
    } catch (err) {
        console.log(err);
    }
}

export const recordTrackingEvents = async (req: Request, res: Response) => {
    const { lat, lng } = req.body;
    const { deliveryId } = req.params;
    try {
        const userId = req?.user?.id;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        await prisma.trackingEvent.create({
            data: {
                eventType: "LOCATION_UPDATE",
                deliveryId: deliveryId,
                locationLat: lat,
                locationLng: lng,
            }
        });
        getIO().of('/mobile')
        .to(`delivery_${deliveryId}`)
        .emit('web:trackDelivery', {deliveryId,lat,lng });
        res.status(200).json({ message: 'Tracking event recorded successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Error recording tracking event' });
    }
}