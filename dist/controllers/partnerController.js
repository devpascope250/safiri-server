"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteStaffPartner = exports.getPartnerByUserType = exports.updatePartnerStaff = exports.RegisterNewPartnerStaff = exports.getAllPartnerStaff = exports.getAllPartners = exports.updatePartner = exports.RegisterNewPartner = void 0;
const prisma_1 = __importDefault(require("../lib/prisma"));
const zod_1 = __importDefault(require("zod"));
const auth_1 = require("../utils/auth");
const auth_service_1 = require("../services/auth.service");
const crypto_1 = __importDefault(require("crypto"));
const paths_1 = require("../utils/paths");
const partnerRegisterSchema = zod_1.default.object({
    email: zod_1.default.string().email({ message: "Invalid email" }),
    firstName: zod_1.default.string().min(2, { message: "First name must be at least 2 characters long" }),
    lastName: zod_1.default.string().min(2, { message: "Last name must be at least 2 characters long" }),
    phone: zod_1.default.string().min(10, { message: "Phone number must be at least 10 characters long" }),
    profilePicture: zod_1.default.string().optional(),
    userType: zod_1.default.string(),
    name: zod_1.default.string().min(2, { message: "Name must be at least 2 characters long" }),
    contactEmail: zod_1.default.string().email({ message: "Invalid email" }),
    contactPhone: zod_1.default.string().min(10, { message: "Phone number must be at least 10 characters long" }),
    tinNumber: zod_1.default.string().optional(),
    logoUrl: zod_1.default.string().optional(),
    status: zod_1.default.string()
});
const newStaffSchema = zod_1.default.object({
    email: zod_1.default.string().email({ message: "Invalid email" }),
    firstName: zod_1.default.string().min(2, { message: "First name must be at least 2 characters long" }),
    lastName: zod_1.default.string().min(2, { message: "Last name must be at least 2 characters long" }),
    phone: zod_1.default.string().min(10, { message: "Phone number must be at least 10 characters long" }),
    // profilePicture: z.string().optional(),
    role: zod_1.default.string({ message: 'Role is rewuires' }),
    warehouseId: zod_1.default.string({ message: "Please select Warehouse For this new Worker" }),
    // convert isActive to boolean
    isActive: zod_1.default.string().optional()
});
const RegisterNewPartner = async (req, res) => {
    var _a, _b, _c, _d, _e, _f;
    const files = req.files;
    try {
        const profilePicPath = (_c = (_b = (_a = files === null || files === void 0 ? void 0 : files.profilePicture) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.filename) !== null && _c !== void 0 ? _c : undefined;
        const partnerLogoPath = (_f = (_e = (_d = files === null || files === void 0 ? void 0 : files.logoUrl) === null || _d === void 0 ? void 0 : _d[0]) === null || _e === void 0 ? void 0 : _e.filename) !== null && _f !== void 0 ? _f : undefined;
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
        };
        const partnerValidatedData = partnerRegisterSchema.parse(validateData);
        // check email exist
        const emailExist = await prisma_1.default.user.findUnique({
            where: {
                email: partnerValidatedData.email
            }
        });
        if (emailExist) {
            (0, paths_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ message: "Email already exist" });
        }
        // contact email exist
        const contactEmailExist = await prisma_1.default.partner.findUnique({
            where: {
                contactEmail: partnerValidatedData.contactEmail
            }
        });
        if (contactEmailExist) {
            (0, paths_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ message: "Contact email already exist" });
        }
        // tinNumber exist
        const tinNumberExist = await prisma_1.default.partner.findUnique({
            where: {
                tinNumber: partnerValidatedData.tinNumber
            }
        });
        if (tinNumberExist) {
            (0, paths_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ message: "Tin number already exist" });
        }
        await prisma_1.default.$transaction(async (tx) => {
            var _a, _b;
            const hashPass = await (0, auth_1.hashPassword)('12345678Asd');
            const partnersave = await tx.partner.create({
                data: {
                    name: partnerValidatedData.name,
                    contactEmail: partnerValidatedData.contactEmail,
                    contactPhone: partnerValidatedData.contactPhone,
                    tinNumber: partnerValidatedData.tinNumber,
                    logoUrl: partnerLogoPath,
                    status: (_a = partnerValidatedData.status) !== null && _a !== void 0 ? _a : 'PENDING',
                    users: {
                        create: {
                            email: partnerValidatedData.email,
                            userType: (_b = partnerValidatedData === null || partnerValidatedData === void 0 ? void 0 : partnerValidatedData.userType) !== null && _b !== void 0 ? _b : 'CLIENT',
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
            const token = crypto_1.default.randomBytes(32).toString('hex');
            await (0, auth_service_1.sendVerificationEmail)(tx, id, partnerValidatedData.email, token);
        }, {
            maxWait: 10000,
            timeout: 15000,
        });
        res.status(201).json({ message: 'User and Partner created successfully' });
    }
    catch (err) {
        (0, paths_1.cleanupUploadedFiles)(files);
        console.log(err);
        if (err instanceof zod_1.default.ZodError) {
            return res.status(400).json({ message: err.errors[0].message });
        }
        return res.status(500).json({ message: 'Internal server error' });
    }
};
exports.RegisterNewPartner = RegisterNewPartner;
// update partner
const updatePartner = async (req, res) => {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p;
    const files = req.files;
    try {
        const profilePicPath = (_c = (_b = (_a = files === null || files === void 0 ? void 0 : files.profilePicture) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.filename) !== null && _c !== void 0 ? _c : undefined;
        const partnerLogoPath = (_f = (_e = (_d = files === null || files === void 0 ? void 0 : files.logoUrl) === null || _d === void 0 ? void 0 : _d[0]) === null || _e === void 0 ? void 0 : _e.filename) !== null && _f !== void 0 ? _f : undefined;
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
        };
        const partnerValidatedData = partnerRegisterSchema.parse(validateData);
        // get user before update
        const user = await prisma_1.default.user.findUnique({
            where: {
                id: req.params.id
            },
            include: {
                partner: true
            }
        });
        if (!user) {
            (0, paths_1.cleanupUploadedFiles)(files);
            return res.status(404).json({ message: 'User not found' });
        }
        // check email exist
        const emailExist = await prisma_1.default.user.findUnique({
            where: {
                email: partnerValidatedData.email
            }
        });
        if (emailExist && emailExist.id !== user.id) {
            console.log(files);
            (0, paths_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ message: "Email is already exist" });
        }
        // contact email exist
        const contactEmailExist = await prisma_1.default.partner.findUnique({
            where: {
                contactEmail: partnerValidatedData.contactEmail
            }
        });
        if (contactEmailExist && contactEmailExist.id !== ((_g = user === null || user === void 0 ? void 0 : user.partner) === null || _g === void 0 ? void 0 : _g.id)) {
            (0, paths_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ message: "Contact email already exist" });
        }
        // tinNumber exist
        const tinNumberExist = await prisma_1.default.partner.findUnique({
            where: {
                tinNumber: partnerValidatedData.tinNumber
            }
        });
        if (tinNumberExist && tinNumberExist.id !== ((_h = user === null || user === void 0 ? void 0 : user.partner) === null || _h === void 0 ? void 0 : _h.id)) {
            (0, paths_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ message: "Tin number already exist" });
        }
        // if profilePicPath
        if (profilePicPath) {
            // unlink current
            if ((0, paths_1.imageFileExists)((_j = user === null || user === void 0 ? void 0 : user.profilePicture) !== null && _j !== void 0 ? _j : '')) {
                (0, paths_1.deleteImage)((_k = user === null || user === void 0 ? void 0 : user.profilePicture) !== null && _k !== void 0 ? _k : '');
            }
        }
        if (partnerLogoPath) {
            // unlink current
            if ((0, paths_1.imageFileExists)((_m = (_l = user === null || user === void 0 ? void 0 : user.partner) === null || _l === void 0 ? void 0 : _l.logoUrl) !== null && _m !== void 0 ? _m : '')) {
                (0, paths_1.deleteImage)((_p = (_o = user === null || user === void 0 ? void 0 : user.partner) === null || _o === void 0 ? void 0 : _o.logoUrl) !== null && _p !== void 0 ? _p : '');
            }
        }
        await prisma_1.default.$transaction(async (tx) => {
            var _a, _b, _c;
            const partnersave = await tx.partner.update({
                where: {
                    id: (_a = user === null || user === void 0 ? void 0 : user.partner) === null || _a === void 0 ? void 0 : _a.id,
                },
                data: {
                    name: partnerValidatedData.name,
                    contactEmail: partnerValidatedData.contactEmail,
                    contactPhone: partnerValidatedData.contactPhone,
                    tinNumber: partnerValidatedData.tinNumber,
                    logoUrl: partnerLogoPath,
                    status: (_b = partnerValidatedData.status) !== null && _b !== void 0 ? _b : 'PENDING',
                    users: {
                        update: {
                            where: {
                                id: user.id,
                            },
                            data: {
                                email: partnerValidatedData.email,
                                userType: (_c = partnerValidatedData === null || partnerValidatedData === void 0 ? void 0 : partnerValidatedData.userType) !== null && _c !== void 0 ? _c : 'CLIENT',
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
    }
    catch (err) {
        (0, paths_1.cleanupUploadedFiles)(files);
        console.log(err);
        if (err instanceof zod_1.default.ZodError) {
            return res.status(400).json({ message: err.errors[0].message });
        }
    }
};
exports.updatePartner = updatePartner;
// get all staff partners
const getAllPartners = async (req, res) => {
    try {
        const partners = await prisma_1.default.user.findMany({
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
            var _a, _b, _c, _d, _e, _f;
            return {
                id: partner.id,
                firstName: partner.firstName,
                lastName: partner.lastName,
                email: partner.email,
                phone: partner.phone,
                profilePicture: `${process.env.BACKEND_URL}/images/${partner.profilePicture}`,
                userType: partner.userType,
                name: (_a = partner.partner) === null || _a === void 0 ? void 0 : _a.name,
                status: (_b = partner.partner) === null || _b === void 0 ? void 0 : _b.status,
                contactEmail: (_c = partner === null || partner === void 0 ? void 0 : partner.partner) === null || _c === void 0 ? void 0 : _c.contactEmail,
                contactPhone: (_d = partner.partner) === null || _d === void 0 ? void 0 : _d.contactPhone,
                tinNumber: (_e = partner.partner) === null || _e === void 0 ? void 0 : _e.tinNumber,
                logoUrl: `${process.env.BACKEND_URL}/images/${(_f = partner.partner) === null || _f === void 0 ? void 0 : _f.logoUrl}`,
                isActive: partner.isActive,
            };
        });
        res.status(200).json(newPartners);
    }
    catch (error) {
        console.error(error);
    }
};
exports.getAllPartners = getAllPartners;
// get all pertners by partner id
const getAllPartnerStaff = async (req, res) => {
    var _a, _b;
    try {
        const partners = await prisma_1.default.user.findMany({
            where: {
                partnerId: (_b = (_a = req === null || req === void 0 ? void 0 : req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id,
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
            var _a, _b;
            return {
                id: partner.id,
                firstName: partner.firstName,
                lastName: partner.lastName,
                email: partner.email,
                phone: partner.phone,
                role: partner.warehouseRole,
                profilePicture: `${process.env.BACKEND_URL}/images/${partner.profilePicture}`,
                warehouseId: partner.warehouseId,
                warehouse_name: (_a = partner.warehouse) === null || _a === void 0 ? void 0 : _a.name,
                warehouse_address: (_b = partner === null || partner === void 0 ? void 0 : partner.warehouse) === null || _b === void 0 ? void 0 : _b.address,
                isActive: partner.isActive,
            };
        });
        res.status(200).json(newPartners);
    }
    catch (error) {
        console.error(error);
    }
};
exports.getAllPartnerStaff = getAllPartnerStaff;
// create new staff partners
const RegisterNewPartnerStaff = async (req, res) => {
    var _a, _b, _c, _d, _e;
    const files = req.files;
    const profilePicPath = (_c = (_b = (_a = files === null || files === void 0 ? void 0 : files.profilePicture) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.filename) !== null && _c !== void 0 ? _c : undefined;
    try {
        const { firstName, lastName, email, phone, warehouseId, role, isActive } = newStaffSchema.parse(req.body);
        const newPassword = await (0, auth_1.hashPassword)('1234567890');
        //check if email exist
        const emailExist = await prisma_1.default.user.findUnique({
            where: {
                email: email
            }
        });
        if (emailExist) {
            (0, paths_1.cleanupUploadedFiles)(files);
            return res.status(400).json({ message: `This email ${email} Is Aleady exist` });
        }
        await prisma_1.default.user.create({
            data: {
                firstName,
                lastName,
                email,
                phone,
                userType: 'PARTNER_STAFF',
                profilePicture: profilePicPath,
                password: newPassword,
                isActive: isActive === "true" ? true : false,
                partnerId: (_e = (_d = req === null || req === void 0 ? void 0 : req.user) === null || _d === void 0 ? void 0 : _d.partner) === null || _e === void 0 ? void 0 : _e.id,
                warehouseId: warehouseId !== null && warehouseId !== void 0 ? warehouseId : '',
                warehouseRole: role
            },
        });
        res.status(200).json({ message: 'Partner staff created successfully' });
    }
    catch (error) {
        (0, paths_1.cleanupUploadedFiles)(files);
        console.error(error);
    }
};
exports.RegisterNewPartnerStaff = RegisterNewPartnerStaff;
const updatePartnerStaff = async (req, res) => {
    var _a, _b, _c, _d;
    const staffId = (_a = req === null || req === void 0 ? void 0 : req.params) === null || _a === void 0 ? void 0 : _a.id;
    const files = req.files;
    const profilePicPath = (_d = (_c = (_b = files === null || files === void 0 ? void 0 : files.profilePicture) === null || _b === void 0 ? void 0 : _b[0]) === null || _c === void 0 ? void 0 : _c.filename) !== null && _d !== void 0 ? _d : undefined;
    try {
        const { firstName, lastName, email, phone, warehouseId, role, isActive } = newStaffSchema.parse(req.body);
        // Check if email exists on another user (excluding current staff)
        const existingUser = await prisma_1.default.user.findFirst({
            where: {
                email: email,
                NOT: {
                    id: staffId
                }
            }
        });
        if (existingUser) {
            (0, paths_1.cleanupUploadedFiles)(files);
            return res.status(400).json({
                message: `Email ${email} is already used by another account`
            });
        }
        // Additional check: Ensure warehouse staff can only be assigned to one warehouse
        if (warehouseId) {
            const currentWarehouseAssignment = await prisma_1.default.user.findFirst({
                where: {
                    id: staffId,
                    warehouseId: { not: null }
                }
            });
            if (currentWarehouseAssignment && currentWarehouseAssignment.warehouseId !== warehouseId) {
                (0, paths_1.cleanupUploadedFiles)(files);
                return res.status(400).json({
                    message: 'Staff member can only be assigned to one warehouse'
                });
            }
        }
        console.log(firstName, lastName, email, phone, warehouseId, role, isActive);
        // // Update user
        const updatedUser = await prisma_1.default.user.update({
            where: { id: staffId },
            data: {
                firstName,
                lastName,
                email,
                phone,
                profilePicture: profilePicPath,
                warehouseId: warehouseId || null, // Explicitly handle null
                warehouseRole: warehouseId ? role : null,
                isActive: isActive === "true" ? true : false,
            }
        });
        res.status(200).json({
            message: 'Staff updated successfully',
            data: updatedUser
        });
    }
    catch (error) {
        (0, paths_1.cleanupUploadedFiles)(files);
        console.error(error);
        res.status(500).json({
            message: 'Failed to update staff',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
};
exports.updatePartnerStaff = updatePartnerStaff;
// get partner by userType
const getPartnerByUserType = async (req, res) => {
    try {
        const userType = req.params.userType;
        const partners = await prisma_1.default.user.findMany({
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
            var _a, _b, _c, _d, _e, _f;
            return {
                id: partner.id,
                firstName: partner.firstName,
                lastName: partner.lastName,
                email: partner.email,
                phone: partner.phone,
                profilePicture: `${process.env.BACKEND_URL}/images/${partner.profilePicture}`,
                userType: partner.userType,
                name: (_a = partner.partner) === null || _a === void 0 ? void 0 : _a.name,
                contactEmail: (_b = partner.partner) === null || _b === void 0 ? void 0 : _b.contactEmail,
                contactPhone: (_c = partner.partner) === null || _c === void 0 ? void 0 : _c.contactPhone,
                tinNumber: (_d = partner.partner) === null || _d === void 0 ? void 0 : _d.tinNumber,
                logoUrl: `${process.env.BACKEND_URL}/images/${(_e = partner.partner) === null || _e === void 0 ? void 0 : _e.logoUrl}`,
                status: (_f = partner.partner) === null || _f === void 0 ? void 0 : _f.status,
            };
        });
        res.status(200).json(newPartners);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal server error' });
    }
};
exports.getPartnerByUserType = getPartnerByUserType;
const deleteStaffPartner = async (req, res) => {
    const staffId = req.params.id;
    try {
        const deletedStaff = await prisma_1.default.user.delete({
            where: {
                id: staffId
            }
        });
        res.status(200).json({ message: 'Staff deleted successfully', data: deletedStaff });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to delete staff' });
    }
};
exports.deleteStaffPartner = deleteStaffPartner;
