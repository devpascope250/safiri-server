import { Request, Response } from "express";
import prisma from "../lib/prisma";
import { UserType, StaffWarehouseRole } from "@prisma/client";
import z from 'zod';
import { hashPassword } from "../utils/auth";
import { sendVerificationEmail } from "../services/auth.service";
import crypto from 'crypto';
import { cleanupUploadedFiles, deleteImage, imageFileExists } from "../utils/paths";
const partnerRegisterSchema = z.object({
    email: z.string().email({ message: "Invalid email" }),
    firstName: z.string().min(2, { message: "First name must be at least 2 characters long" }),
    lastName: z.string().min(2, { message: "Last name must be at least 2 characters long" }),
    phone: z.string().min(10, { message: "Phone number must be at least 10 characters long" }),
    profilePicture: z.string().optional(),
    userType: z.string(),
    name: z.string().min(2, { message: "Name must be at least 2 characters long" }),
    contactEmail: z.string().email({ message: "Invalid email" }),
    contactPhone: z.string().min(10, { message: "Phone number must be at least 10 characters long" }),
    tinNumber: z.string().optional(),
    logoUrl: z.string().optional(),
    status: z.string()
});

const newStaffSchema = z.object({
    email: z.string().email({ message: "Invalid email" }),
    firstName: z.string().min(2, { message: "First name must be at least 2 characters long" }),
    lastName: z.string().min(2, { message: "Last name must be at least 2 characters long" }),
    phone: z.string().min(10, { message: "Phone number must be at least 10 characters long" }),
    // profilePicture: z.string().optional(),
    role: z.string({ message: 'Role is rewuires' }),
    warehouseId: z.string({ message: "Please select Warehouse For this new Worker" }),
    // convert isActive to boolean
    isActive: z.string().optional()

})
export const RegisterNewPartner = async (req: Request, res: Response) => {
    const files = req.files as {
        profilePicture?: Express.Multer.File[];
        logoUrl?: Express.Multer.File[];
    };
    try {
        const profilePicPath = files?.profilePicture?.[0]?.filename ?? undefined;
        const partnerLogoPath = files?.logoUrl?.[0]?.filename ?? undefined;

        const validateData = {
            email: req.body.email,
            firstName: req.body.firstName,
            lastName: req.body.lastName,
            phone: req.body.phone,
            userType: req.body.userType,
            name: req.body.name,
            contactEmail: req.body.contactEmail,
            contactPhone: req.body.contactPhone,
            tinNumber: req.body.tinNumber,
            profilePicture: profilePicPath,
            logoUrl: partnerLogoPath,
            status: req.body.status
        }

        const partnerValidatedData = partnerRegisterSchema.parse(validateData);

        // check email exist
        const emailExist = await prisma.user.findUnique({
            where: {
                email: partnerValidatedData.email
            }
        });
        if (emailExist) {
            cleanupUploadedFiles(files);
            return res.status(400).json({ message: "Email already exist" });
        }

        // contact email exist
        const contactEmailExist = await prisma.partner.findUnique({
            where: {
                contactEmail: partnerValidatedData.contactEmail
            }
        });
        if (contactEmailExist) {
            cleanupUploadedFiles(files);
            return res.status(400).json({ message: "Contact email already exist" });
        }
        // tinNumber exist
        const tinNumberExist = await prisma.partner.findUnique({
            where: {
                tinNumber: partnerValidatedData.tinNumber
            }
        });
        if (tinNumberExist) {
            cleanupUploadedFiles(files);
            return res.status(400).json({ message: "Tin number already exist" });
        }
        await prisma.$transaction(async (tx) => {
            const hashPass = await hashPassword('12345678Asd');
            const partnersave = await tx.partner.create({
                data: {
                    name: partnerValidatedData.name,
                    contactEmail: partnerValidatedData.contactEmail,
                    contactPhone: partnerValidatedData.contactPhone,
                    tinNumber: partnerValidatedData.tinNumber,
                    logoUrl: partnerLogoPath,
                    status: (partnerValidatedData.status as any) ?? ('PENDING' as any),
                    users: {
                        create: {
                            email: partnerValidatedData.email,
                            userType: (partnerValidatedData?.userType as UserType) ?? ('CLIENT' as UserType),
                            password: hashPass,
                            firstName: partnerValidatedData.firstName,
                            isActive: true,
                            lastName: partnerValidatedData.lastName,
                            phone: partnerValidatedData.phone,
                            profilePicture: profilePicPath,
                        },
                    },
                },
                include: {
                    users: true,
                },
            });
            const id = partnersave.users[0].id;
            const token = crypto.randomBytes(32).toString('hex');
            await sendVerificationEmail(tx, id, partnerValidatedData.email, token);
        },
            {
                maxWait: 10000,
                timeout: 15000,
            });
        res.status(201).json({ message: 'User and Partner created successfully' });
    } catch (err) {
        cleanupUploadedFiles(files);
        console.log(err);

        if (err instanceof z.ZodError) {
            return res.status(400).json({ message: err.errors[0].message });
        }
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// update partner
export const updatePartner = async (req: Request, res: Response) => {
    const files = req.files as {
        profilePicture?: Express.Multer.File[];
        logoUrl?: Express.Multer.File[];
    };
    try {


        const profilePicPath = files?.profilePicture?.[0]?.filename ?? undefined;
        const partnerLogoPath = files?.logoUrl?.[0]?.filename ?? undefined;

        const validateData = {
            email: req.body.email,
            firstName: req.body.firstName,
            lastName: req.body.lastName,
            phone: req.body.phone,
            userType: req.body.userType,
            name: req.body.name,
            contactEmail: req.body.contactEmail,
            contactPhone: req.body.contactPhone,
            tinNumber: req.body.tinNumber,
            profilePicture: profilePicPath,
            logoUrl: partnerLogoPath,
            status: req.body.status
        }

        const partnerValidatedData = partnerRegisterSchema.parse(validateData);
        // get user before update
        const user = await prisma.user.findUnique({
            where: {
                id: req.params.id
            },
            include: {
                partner: true
            }
        });
        if (!user) {
            cleanupUploadedFiles(files);
            return res.status(404).json({ message: 'User not found' });
        }
        // check email exist
        const emailExist = await prisma.user.findUnique({
            where: {
                email: partnerValidatedData.email
            }
        });
        if (emailExist && emailExist.id !== user.id) {
            console.log(files);

            cleanupUploadedFiles(files);
            return res.status(400).json({ message: "Email is already exist" });
        }

        // contact email exist
        const contactEmailExist = await prisma.partner.findUnique({
            where: {
                contactEmail: partnerValidatedData.contactEmail
            }
        });
        if (contactEmailExist && contactEmailExist.id !== user?.partner?.id) {
            cleanupUploadedFiles(files);
            return res.status(400).json({ message: "Contact email already exist" });
        }
        // tinNumber exist
        const tinNumberExist = await prisma.partner.findUnique({
            where: {
                tinNumber: partnerValidatedData.tinNumber
            }
        });
        if (tinNumberExist && tinNumberExist.id !== user?.partner?.id) {
            cleanupUploadedFiles(files);
            return res.status(400).json({ message: "Tin number already exist" });
        }

        // if profilePicPath
        if (profilePicPath) {
            // unlink current
            if (imageFileExists(user?.profilePicture ?? '')) {
                deleteImage(user?.profilePicture ?? '');
            }

        }

        if (partnerLogoPath) {
            // unlink current
            if (imageFileExists(user?.partner?.logoUrl ?? '')) {
                deleteImage(user?.partner?.logoUrl ?? '');
            }
        }
        await prisma.$transaction(async (tx) => {
            const partnersave = await tx.partner.update({
                where: {
                    id: user?.partner?.id,
                },
                data: {
                    name: partnerValidatedData.name,
                    contactEmail: partnerValidatedData.contactEmail,
                    contactPhone: partnerValidatedData.contactPhone,
                    tinNumber: partnerValidatedData.tinNumber,
                    logoUrl: partnerLogoPath,
                    status: (partnerValidatedData.status as any) ?? ('PENDING' as any),
                    users: {
                        update: {
                            where: {
                                id: user.id,
                            },
                            data: {
                                email: partnerValidatedData.email,
                                userType: (partnerValidatedData?.userType as UserType) ?? ('CLIENT' as UserType),
                                firstName: partnerValidatedData.firstName,
                                lastName: partnerValidatedData.lastName,
                                phone: partnerValidatedData.phone,
                                profilePicture: profilePicPath,
                            }
                        }
                    },
                },
                include: {
                    users: true,
                },
            });
        });
        res.status(200).json({ message: 'Partner updated successfully' });
    } catch (err) {
        cleanupUploadedFiles(files);
        console.log(err);
        if (err instanceof z.ZodError) {
            return res.status(400).json({ message: err.errors[0].message });
        }
    }
}

// get all staff partners
export const getAllPartners = async (req: Request, res: Response) => {
    try {
        const partners = await prisma.user.findMany({
            where: {
                // user not ADMIN
                userType: {
                    not: 'ADMIN',
                }
            },
            include: {
                partner: true,
            },
        });

        const newPartners = partners.map((partner) => {
            return {
                id: partner.id,
                firstName: partner.firstName,
                lastName: partner.lastName,
                email: partner.email,
                phone: partner.phone,
                profilePicture: `${process.env.BACKEND_URL}/images/${partner.profilePicture}`,
                userType: partner.userType,
                name: partner.partner?.name,
                status: partner.partner?.status,
                contactEmail: partner?.partner?.contactEmail,
                contactPhone: partner.partner?.contactPhone,
                tinNumber: partner.partner?.tinNumber,
                logoUrl: `${process.env.BACKEND_URL}/images/${partner.partner?.logoUrl}`,
                isActive: partner.isActive,
            }
        })
        res.status(200).json(newPartners);
    } catch (error) {
        console.error(error);
    }
}

// get all pertners by partner id

export const getAllPartnerStaff = async (req: Request, res: Response) => {
    try {
        const partners = await prisma.user.findMany({
            where: {
                partnerId: req?.user?.partner?.id,
                // user not ADMIN
                userType: {
                    not: 'PARTNER_ADMIN',
                }
            },
            include: {
                warehouse: true,
            },
        });

        const newPartners = partners.map((partner) => {
            return {
                id: partner.id,
                firstName: partner.firstName,
                lastName: partner.lastName,
                email: partner.email,
                phone: partner.phone,
                role: partner.warehouseRole,
                profilePicture: `${process.env.BACKEND_URL}/images/${partner.profilePicture}`,
                warehouseId: partner.warehouseId,
                warehouse_name: partner.warehouse?.name,
                warehouse_address: partner?.warehouse?.address,
                isActive: partner.isActive,
            }
        })
        res.status(200).json(newPartners);
    } catch (error) {
        console.error(error);
    }
}
// create new staff partners

export const RegisterNewPartnerStaff = async (req: Request, res: Response) => {
    const files = req.files as {
        profilePicture?: Express.Multer.File[];
    };
    const profilePicPath = files?.profilePicture?.[0]?.filename ?? undefined;
    try {
        const { firstName, lastName, email, phone, warehouseId, role, isActive } = newStaffSchema.parse(req.body);
        const newPassword = await hashPassword('1234567890');
        //check if email exist
        const emailExist = await prisma.user.findUnique({
            where: {
                email: email
            }
        });
        if (emailExist) {
            cleanupUploadedFiles(files);
            return res.status(400).json({ message: `This email ${email} Is Aleady exist` });
        }
            await prisma.user.create({
                data: {
                    firstName,
                    lastName,
                    email,
                    phone,
                    userType: 'PARTNER_STAFF',
                    profilePicture: profilePicPath,
                    password: newPassword,
                    isActive: isActive === "true" ? true : false,
                    partnerId: req?.user?.partner?.id,
                    warehouseId: warehouseId ?? '',
                    warehouseRole: role as StaffWarehouseRole
                },

            });
        res.status(200).json({ message: 'Partner staff created successfully' });
    } catch (error) {
        cleanupUploadedFiles(files);
        console.error(error);
    }
}

export const updatePartnerStaff = async (req: Request, res: Response) => {
    const staffId = req?.params?.id;
    
    const files = req.files as {
        profilePicture?: Express.Multer.File[];
    };
    const profilePicPath = files?.profilePicture?.[0]?.filename ?? undefined;

    try {
        const { firstName, lastName, email, phone, warehouseId, role, isActive } = newStaffSchema.parse(req.body);

        // Check if email exists on another user (excluding current staff)
        const existingUser = await prisma.user.findFirst({
            where: {
                email: email,
                NOT: {
                    id: staffId
                }
            }
        });

        if (existingUser) {
            cleanupUploadedFiles(files);
            return res.status(400).json({ 
                message: `Email ${email} is already used by another account` 
            });
        }

        // Additional check: Ensure warehouse staff can only be assigned to one warehouse
        if (warehouseId) {
            const currentWarehouseAssignment = await prisma.user.findFirst({
                where: {
                    id: staffId,
                    warehouseId: { not: null }
                }
            });

            if (currentWarehouseAssignment && currentWarehouseAssignment.warehouseId !== warehouseId) {
                cleanupUploadedFiles(files);
                return res.status(400).json({
                    message: 'Staff member can only be assigned to one warehouse'
                });
            }
        }
        console.log( firstName, lastName, email, phone, warehouseId, role, isActive );
        
        // // Update user
        const updatedUser = await prisma.user.update({
            where: { id: staffId },
            data: {
                firstName,
                lastName,
                email,
                phone,
                profilePicture: profilePicPath,
                warehouseId: warehouseId || null, // Explicitly handle null
                warehouseRole: warehouseId ? (role as StaffWarehouseRole) : null,
                isActive: isActive === "true" ? true : false,
            }
        });

        res.status(200).json({ 
            message: 'Staff updated successfully',
            data: updatedUser 
        });
    } catch (error) {
        cleanupUploadedFiles(files);
        console.error(error);
        res.status(500).json({ 
            message: 'Failed to update staff',
            error: error instanceof Error ? error.message : 'Unknown error' 
        });
    }
}

// get partner by userType
export const getPartnerByUserType = async (req: Request, res: Response) => {
    try {
        const userType = req.params.userType as UserType;
        const partners = await prisma.user.findMany({
            where: {
                // user not admin and userType is userType
                userType: userType,
                NOT: {
                    userType: 'ADMIN'
                }
            },
            include: {
                partner: true,
            },
        });

        const newPartners = partners.map((partner) => {
            return {
                id: partner.id,
                firstName: partner.firstName,
                lastName: partner.lastName,
                email: partner.email,
                phone: partner.phone,
                profilePicture: `${process.env.BACKEND_URL}/images/${partner.profilePicture}`,
                userType: partner.userType,
                name: partner.partner?.name,
                contactEmail: partner.partner?.contactEmail,
                contactPhone: partner.partner?.contactPhone,
                tinNumber: partner.partner?.tinNumber,
                logoUrl: `${process.env.BACKEND_URL}/images/${partner.partner?.logoUrl}`,
                status: partner.partner?.status,
            }
        });
        res.status(200).json(newPartners);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal server error' });
    }
}




export const deleteStaffPartner = async (req: Request, res: Response) => {
    const staffId = req.params.id;
    try {
        const deletedStaff = await prisma.user.delete({
            where: {
                id: staffId
            }
        });
        res.status(200).json({ message: 'Staff deleted successfully', data: deletedStaff });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to delete staff' });
    }
}