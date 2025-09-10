"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.userLogout = exports.isAuthenticated = exports.getProfile = exports.changeProfilePicture = exports.updateUserPassword = exports.updateUserProfile = exports.mobileUserRegister = exports.userRegister = exports.mobileRefreshToken = exports.mobileAppLogin = exports.userLogin = void 0;
const prisma_1 = __importDefault(require("../lib/prisma"));
const client_1 = require("@prisma/client");
const auth_1 = require("../utils/auth");
const jwt_jwe_1 = require("../utils/jwt-jwe");
const zod_1 = require("zod");
const crypto_1 = __importDefault(require("crypto"));
const auth_service_1 = require("../services/auth.service");
const paths_1 = require("../utils/paths");
const userLogin = async (req, res) => {
    const loginSchema = zod_1.z.object({
        email: zod_1.z.string({ message: "Invalid username" }),
        password: zod_1.z.string({ message: 'password id required' })
    });
    try {
        const { email, password } = loginSchema.parse(req.body);
        const user = await prisma_1.default.user.findUnique({
            where: {
                email: email
            }
        });
        if (!user || !user.password) {
            return res.status(404).json({ message: "Your Account not exist, try to Register now." });
        }
        const verify = await (0, auth_1.verifyPassword)(password, user.password);
        if (!verify) {
            return res.status(401).json({ message: "Invalid password" });
        }
        if (!user.isActive) {
            return res.status(401).json({ message: "User is not active" });
        }
        if (user.isOnline && user.deviceId && user.deviceId !== req.cookies.deviceId) {
            return res.status(401).json({ message: "User is already logged in from another device" });
        }
        if (!user.isVerified) {
            return res.status(401).json({ message: "Please verify your email account" });
        }
        // device id
        // const deviceId = uuidv4();
        // setCertainCookie(res, 'deviceId', deviceId);
        // Generate and set token immediately
        const genToken = await (0, jwt_jwe_1.generateEncryptedToken)(user.id);
        // const genRefreshToken: string  = generateRefreshToken(user.id);
        // setAuthCookies(res, genToken, genRefreshToken);
        // Then do the transaction
        await prisma_1.default.$transaction(async (tx) => {
            var _a, _b;
            await tx.user.update({
                where: {
                    id: user.id
                },
                data: {
                    // deviceId: deviceId,
                    lastLogin: new Date(),
                    isOnline: true
                }
            });
            await tx.auditLog.create({
                data: {
                    userId: user.id,
                    action: "login",
                    userIp: (_a = req.ip) !== null && _a !== void 0 ? _a : '',
                    entityId: user.id,
                    entityType: "user",
                    browser: (_b = req.headers['user-agent']) !== null && _b !== void 0 ? _b : '',
                }
            });
        });
        res.status(200).json({
            id: user.id,
            email: user.email,
            token: genToken,
            userType: user.userType
        });
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ message: error.errors[0].message });
        }
        console.log(error);
        res.status(500).json({ message: "Internal server error" });
    }
};
exports.userLogin = userLogin;
// mobile App login
const mobileAppLogin = async (req, res) => {
    const loginSchema = zod_1.z.object({
        email: zod_1.z.string({ message: "Invalid username" }),
        password: zod_1.z.string({ message: 'Password is required' })
    });
    try {
        const { email, password } = loginSchema.parse(req.body);
        const user = await prisma_1.default.user.findUnique({
            where: {
                email: email
            }
        });
        if (!user || !user.password) {
            return res.status(404).json({ message: "Your Account not exist, try to Register now." });
        }
        const verify = await (0, auth_1.verifyPassword)(password, user.password);
        if (!verify) {
            return res.status(401).json({ message: "Incorrect password" });
        }
        if (!user.isActive) {
            return res.status(401).json({ message: "Your account is not Active, call admin", });
        }
        if (!user.isVerified) {
            return res.status(401).json({ message: "ACCOUNT_IS_NOT_VERIFIED" });
        }
        const genAccessToken = (0, auth_1.generateAccessToken)(user.id);
        const genRefreshToken = (0, auth_1.generateRefreshToken)(user.id);
        // Then do the transaction
        await prisma_1.default.$transaction(async (tx) => {
            var _a, _b;
            await tx.user.update({
                where: {
                    id: user.id
                },
                data: {
                    // deviceId: deviceId,
                    lastLogin: new Date(),
                    isOnline: true
                }
            });
            await tx.auditLog.create({
                data: {
                    userId: user.id,
                    action: "login",
                    userIp: (_a = req.ip) !== null && _a !== void 0 ? _a : '',
                    entityId: user.id,
                    entityType: "user",
                    browser: (_b = req.headers['user-agent']) !== null && _b !== void 0 ? _b : '',
                }
            });
        });
        res.status(200).json({
            user_id: user.id,
            email: user.email,
            access_token: genAccessToken,
            refresh_token: genRefreshToken,
            user_type: user.userType,
            first_name: user.firstName,
            last_name: user.lastName,
        });
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ message: error.errors[0].message });
        }
        console.log(error);
        res.status(500).json({ message: "Internal server error" });
    }
};
exports.mobileAppLogin = mobileAppLogin;
// mobile refresh token
const mobileRefreshToken = async (req, res) => {
    var _a;
    // get refresh token from header 
    const refreshToken = (_a = req.headers.authorization) === null || _a === void 0 ? void 0 : _a.split(' ')[1];
    if (!refreshToken) {
        return res.status(401).json({ message: "Refresh token is required" });
    }
    try {
        const decoded = (0, auth_1.verifyRefreshToken)(refreshToken);
        const user = await prisma_1.default.user.findUnique({
            where: {
                id: decoded === null || decoded === void 0 ? void 0 : decoded.userId
            }
        });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        res.status(200).json({
            user_id: user.id,
            email: user.email,
            access_token: (0, auth_1.generateAccessToken)(user.id),
            refresh_token: (0, auth_1.generateRefreshToken)(user.id),
            user_type: user.userType,
            first_name: user.firstName,
            last_name: user.lastName,
        });
    }
    catch (error) {
        console.log(error);
        res.status(500).json({ message: "Internal server error" });
    }
};
exports.mobileRefreshToken = mobileRefreshToken;
// register new user
const registerSchema = zod_1.z.object({
    email: zod_1.z.string().email({ message: "Invalid email" }),
    password: zod_1.z.string().min(8, { message: "Password must be at least 8 characters long" }),
    firstName: zod_1.z.string().min(2, { message: "First name must be at least 2 characters long" }),
    lastName: zod_1.z.string().min(2, { message: "Last name must be at least 2 characters long" }),
    phone: zod_1.z.string().min(10, { message: "Phone number must be at least 10 characters long" }),
    confirmPassword: zod_1.z.string().min(8, { message: "Password must be at least 8 characters long" }),
    profilePicture: zod_1.z.string().optional(),
    userType: zod_1.z.string().optional()
})
    .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"]
});
const partnerRegisterSchema = zod_1.z.object({
    name: zod_1.z.string().min(2, { message: "Name must be at least 2 characters long" }),
    contactEmail: zod_1.z.string().email({ message: "Invalid email" }),
    contactPhone: zod_1.z.string().min(10, { message: "Phone number must be at least 10 characters long" }),
    tinNumber: zod_1.z.string().optional(),
    logoUrl: zod_1.z.string().optional(),
    status: zod_1.z.string().optional()
});
const mobileUserRegisterSchema = zod_1.z.object({
    email: zod_1.z.string().email({ message: "Invalid email" }),
    password: zod_1.z.string().min(8, { message: "Password must be at least 8 characters long" }),
    confirmPassword: zod_1.z.string().min(8, { message: "Password must be at least 8 characters long" }),
    firstName: zod_1.z.string().min(2, { message: "First name must be at least 2 characters long" }),
    lastName: zod_1.z.string().min(2, { message: "Last name must be at least 2 characters long" }),
    phone: zod_1.z.string().min(10, { message: "Phone number must be at least 10 characters long" }),
    city: zod_1.z.string().optional(),
    country: zod_1.z.string().optional(),
    address: zod_1.z.string().optional(),
    userType: zod_1.z.nativeEnum(client_1.UserType).optional()
}).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"]
});
const userRegister = async (req, res) => {
    var _a, _b, _c, _d, _e, _f;
    try {
        const validatedData = registerSchema.parse(req.body);
        const partnerValidatedData = partnerRegisterSchema.parse(req.body);
        const files = req.files;
        const profilePicPath = (_c = (_b = (_a = files === null || files === void 0 ? void 0 : files.profilePicture) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.filename) !== null && _c !== void 0 ? _c : null;
        const partnerLogoPath = (_f = (_e = (_d = files === null || files === void 0 ? void 0 : files.logo) === null || _d === void 0 ? void 0 : _d[0]) === null || _e === void 0 ? void 0 : _e.filename) !== null && _f !== void 0 ? _f : null;
        // check email exist
        const emailExist = await prisma_1.default.user.findUnique({
            where: {
                email: validatedData.email
            }
        });
        if (emailExist) {
            return res.status(400).json({ message: "Email already exist" });
        }
        await prisma_1.default.$transaction(async (tx) => {
            var _a, _b;
            const hashPass = await (0, auth_1.hashPassword)(validatedData.password);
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
                            email: validatedData.email,
                            userType: (_b = validatedData === null || validatedData === void 0 ? void 0 : validatedData.userType) !== null && _b !== void 0 ? _b : 'CLIENT',
                            password: hashPass,
                            firstName: validatedData.firstName,
                            lastName: validatedData.lastName,
                            phone: validatedData.phone,
                            profilePicture: profilePicPath,
                            isActive: true
                        },
                    },
                },
                include: {
                    users: true,
                },
            });
            const id = partnersave.users[0].id;
            const token = crypto_1.default.randomBytes(32).toString('hex');
            await (0, auth_service_1.sendVerificationEmail)(tx, id, validatedData.email, token);
        }, {
            maxWait: 10000,
            timeout: 15000,
        });
        res.status(201).json({ message: 'User and Partner created successfully' });
    }
    catch (err) {
        if (err instanceof zod_1.z.ZodError) {
            res.status(400).json({ message: err.errors[0].message });
        }
        console.error(err);
        return res.status(500).json({ message: 'Internal server error' });
    }
};
exports.userRegister = userRegister;
// mobile user create Account
const mobileUserRegister = async (req, res) => {
    try {
        const usermobilereg = mobileUserRegisterSchema.parse(req.body);
        // check email exist
        const emailExist = await prisma_1.default.user.findUnique({
            where: {
                email: usermobilereg.email
            }
        });
        if (emailExist) {
            return res.status(400).json({ message: "Email already exist" });
        }
        var verfyToken = '';
        await prisma_1.default.$transaction(async (tx) => {
            var _a;
            const hashPass = await (0, auth_1.hashPassword)(usermobilereg.password);
            const userCreation = await tx.user.create({
                data: {
                    email: usermobilereg.email,
                    userType: (_a = usermobilereg.userType) !== null && _a !== void 0 ? _a : 'CLIENT',
                    password: hashPass,
                    firstName: usermobilereg.firstName,
                    lastName: usermobilereg.lastName,
                    phone: usermobilereg.phone,
                    address: usermobilereg.address,
                    city: usermobilereg.city,
                    country: usermobilereg.country,
                    isActive: true
                },
            });
            // generate otp of 6 digits
            const genOtp = Math.floor(100000 + Math.random() * 900000);
            // create expiration of 10 minutes
            const expiration = new Date();
            expiration.setMinutes(expiration.getMinutes() + 10);
            const verificationToken = (0, auth_1.generateOtpToken)(userCreation.id);
            await tx.otpVerification.create({
                data: {
                    verificationToken: verificationToken,
                    otp: genOtp.toString(),
                    expiresAt: expiration,
                    userId: userCreation.id,
                },
            });
            await (0, auth_service_1.sendOtpEmail)(userCreation.email, genOtp.toString());
            verfyToken = verificationToken;
        }, {
            maxWait: 10000,
            timeout: 15000,
        });
        res.status(201).json({ token: verfyToken.toString() });
    }
    catch (err) {
        if (err instanceof zod_1.z.ZodError) {
            res.status(400).json({ message: err.errors[0].message });
        }
        console.error(err);
        return res.status(500).json({ message: 'Internal server error' });
    }
};
exports.mobileUserRegister = mobileUserRegister;
// upadate user profile
const updateProfileSchema = zod_1.z.object({
    firstName: zod_1.z.string().min(2, { message: "First name must be at least 2 characters long" }),
    lastName: zod_1.z.string().min(2, { message: "Last name must be at least 2 characters long" }),
});
// change passowrds
const updatePasswords = zod_1.z.object({
    currentPassword: zod_1.z.string({ message: "Please provide current password" }),
    password: zod_1.z.string().min(8, { message: "Password must be at least 8 characters long" }),
    confirmPassword: zod_1.z.string().min(8, { message: "Password must be at least 8 characters long" }),
})
    .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"]
});
const updateUserProfile = async (req, res) => {
    var _a;
    try {
        const id = (_a = req.user) === null || _a === void 0 ? void 0 : _a.id;
        const { firstName, lastName } = updateProfileSchema.parse(req.body);
        await prisma_1.default.$transaction(async (tx) => {
            const getOldData = await tx.user.findUnique({
                where: {
                    id: id,
                },
            });
            await tx.user.update({
                where: {
                    id: id,
                },
                data: {
                    firstName,
                    lastName,
                },
            });
            await tx.auditLog.create({
                data: {
                    userId: id,
                    action: 'UPDATE',
                    browser: req.headers['user-agent'],
                    userIp: req.headers['x-forwarded-for'] || req.socket.remoteAddress || '',
                    entityId: id,
                    entityType: 'USER',
                    oldData: JSON.stringify(getOldData),
                    newData: JSON.stringify({ firstName, lastName }),
                },
            });
        });
        res.status(200).json({ message: 'User profile updated successfully' });
    }
    catch (err) {
        console.log(err);
        if (err instanceof zod_1.z.ZodError) {
            res.status(400).json({ message: err.errors[0].message });
        }
        else {
            res.status(500).json({ message: 'Internal server error' });
        }
    }
};
exports.updateUserProfile = updateUserProfile;
// update user passwords
const updateUserPassword = async (req, res) => {
    var _a;
    try {
        const id = (_a = req.user) === null || _a === void 0 ? void 0 : _a.id;
        const { currentPassword, password } = updatePasswords.parse(req.body);
        // verify current password
        const user = await prisma_1.default.user.findUnique({
            where: {
                id: id,
            },
        });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        if (!await (0, auth_1.verifyPassword)(currentPassword, user === null || user === void 0 ? void 0 : user.password)) {
            return res.status(400).json({ message: 'Current password is incorrect' });
        }
        const hashPass = await (0, auth_1.hashPassword)(password);
        // check is old password and new password are same
        if (await (0, auth_1.verifyPassword)(password, user === null || user === void 0 ? void 0 : user.password)) {
            return res.status(400).json({ message: 'New password cannot be same as old password' });
        }
        await prisma_1.default.$transaction(async (tx) => {
            const getOldData = await tx.user.findUnique({
                where: {
                    id: id,
                },
            });
            await tx.user.update({
                where: {
                    id: id,
                },
                data: {
                    password: hashPass,
                },
            });
            await tx.auditLog.create({
                data: {
                    userId: id,
                    action: 'UPDATE',
                    browser: req.headers['user-agent'],
                    userIp: req.headers['x-forwarded-for'] || req.socket.remoteAddress || '',
                    entityId: id,
                    entityType: 'USER',
                    oldData: JSON.stringify(getOldData),
                    newData: JSON.stringify({ password: hashPass }),
                },
            });
        });
        res.status(200).json({ message: 'User password updated successfully' });
    }
    catch (err) {
        if (err instanceof zod_1.z.ZodError) {
            res.status(400).json({ message: err.errors[0].message });
        }
        else {
            res.status(500).json({ message: 'Internal server error' });
        }
    }
};
exports.updateUserPassword = updateUserPassword;
const changeProfilePicture = async (req, res) => {
    var _a, _b;
    try {
        const files = req.files;
        if (!files.profilePicture) {
            return res.status(400).json({ message: 'Profile picture is required' });
        }
        const id = (_a = req.user) === null || _a === void 0 ? void 0 : _a.id;
        const profilePicPath = (_b = files.profilePicture[0].filename) !== null && _b !== void 0 ? _b : null;
        // get existed image
        const existedImage = await prisma_1.default.user.findUnique({
            where: {
                id: id,
            },
            select: {
                profilePicture: true,
            },
        });
        if ((0, paths_1.imageFileExists)(existedImage === null || existedImage === void 0 ? void 0 : existedImage.profilePicture)) {
            (0, paths_1.deleteImage)(existedImage === null || existedImage === void 0 ? void 0 : existedImage.profilePicture);
        }
        await prisma_1.default.user.update({
            where: {
                id: id,
            },
            data: {
                profilePicture: profilePicPath,
            },
        });
        res.status(200).json({
            message: 'Profile picture updated successfully'
        });
    }
    catch (err) {
        console.log(err);
    }
};
exports.changeProfilePicture = changeProfilePicture;
const getProfile = async (req, res) => {
    var _a;
    try {
        // BACKEND_URL
        const id = (_a = req.user) === null || _a === void 0 ? void 0 : _a.id;
        const user = await prisma_1.default.user.findUnique({
            where: {
                id: id,
            },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                phone: true,
                profilePicture: true,
                userType: true,
                isOnline: true,
                createdAt: true,
                lastLogin: true,
                partner: {
                    select: {
                        id: true,
                        name: true,
                        contactEmail: true,
                        contactPhone: true,
                        tinNumber: true,
                        logoUrl: true,
                        status: true,
                    },
                },
            },
        });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        user.profilePicture = user.profilePicture ? `${process.env.BACKEND_URL}/images/${user.profilePicture}` : null;
        res.status(200).json(user);
    }
    catch (err) {
        console.error(err);
    }
};
exports.getProfile = getProfile;
const isAuthenticated = async (req, res) => {
    res.status(200).json(req.user);
};
exports.isAuthenticated = isAuthenticated;
const userLogout = async (req, res) => {
    var _a, _b;
    try {
        const id = (_a = req.user) === null || _a === void 0 ? void 0 : _a.id;
        if (!id) {
            return res.status(401).json({ message: 'User not authenticated' });
        }
        // Get client IP address (handling various header scenarios)
        const userIp = req.headers['x-forwarded-for'] ||
            ((_b = req.socket) === null || _b === void 0 ? void 0 : _b.remoteAddress) ||
            'unknown';
        // Convert IP to string in case it's an array
        const ipAddress = Array.isArray(userIp) ? userIp[0] : String(userIp);
        await prisma_1.default.$transaction(async (tx) => {
            await tx.user.update({
                where: { id },
                data: {
                    isOnline: false,
                    deviceId: null,
                },
            });
            await tx.auditLog.create({
                data: {
                    userId: id,
                    action: 'logout',
                    browser: req.headers['user-agent'] || 'unknown',
                    userIp: ipAddress,
                    entityId: id,
                    entityType: 'USER',
                },
            });
        });
        (0, auth_1.clearAuthCookies)(res);
        res.status(200).json({ message: 'User logged out successfully' });
    }
    catch (err) {
        console.error('Logout error:', err);
        // More specific error handling
        if (err instanceof client_1.Prisma.PrismaClientKnownRequestError) {
            return res.status(400).json({
                message: 'Database error during logout',
                error: err.message
            });
        }
        res.status(500).json({
            message: 'Internal server error during logout',
            error: err instanceof Error ? err.message : 'Unknown error'
        });
    }
};
exports.userLogout = userLogout;
