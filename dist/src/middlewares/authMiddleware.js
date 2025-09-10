"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = authMiddleware;
exports.verifyIoUserToken = verifyIoUserToken;
const prisma_1 = __importDefault(require("../lib/prisma"));
const auth_1 = require("../utils/auth");
const jwt_jwe_1 = require("../utils/jwt-jwe");
// Define the possible user types
const authType = ['CLIENT', 'ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF', 'CARRIER', 'DRIVER'];
function authMiddleware(allowedRoles) {
    return async (req, res, next) => {
        var _a;
        // use token from cookies exist or use authorization header by Bearer token
        const token = req.cookies.log_token || ((_a = req.headers.authorization) === null || _a === void 0 ? void 0 : _a.split(' ')[1]);
        // If no token is found, return unauthorized
        if (!token) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        // check X-Platform from header
        if (!req.headers['x-platform']) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        const decode = req.headers['x-platform'] === "WEB" ? await (0, jwt_jwe_1.verifyEncryptedToken)(token) : req.headers['x-platform'] === "MOBILE-APP" ? (0, auth_1.verifyAccessToken)(token) : (0, auth_1.verifyAccessToken)(token);
        if (!decode) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        try {
            const user = await prisma_1.default.user.findUnique({
                where: {
                    id: decode.userId,
                    isActive: true,
                    isOnline: true
                },
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    profilePicture: true,
                    email: true,
                    userType: true,
                    warehouseId: true,
                    partner: {
                        select: {
                            id: true,
                        }
                    },
                    // assignedWarehouseStaff: {
                    //     select: {
                    //         warehouse: {
                    //             select: {
                    //                 id: true,
                    //                 name: true
                    //             }
                    //         }
                    //     }
                    // }
                }
            });
            if (!user) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            // Check if user's role is included in the allowed roles
            if (!allowedRoles.includes(user.userType)) {
                return res.status(403).json({ message: 'Forbidden' });
            }
            // Attach user to request for use in subsequent middleware/route handlers
            req.user = Object.assign(Object.assign(Object.assign({ id: user.id, firstName: user.firstName, lastName: user.lastName, profilePicture: user.profilePicture ? `${process.env.BACKEND_URL}/images/${user.profilePicture}` : '', email: user.email, userType: user.userType }, (user.warehouseId ? { warehouseId: user.warehouseId } : {})), (user.partner ? { partner: user.partner } : {})), { platform: req.headers['x-platform'], authToken: token });
            next();
        }
        catch (error) {
            console.error(error);
            return res.status(500).json({ message: 'Internal Server Error' });
        }
    };
}
// authUtils.ts
async function verifyIoUserToken(token, platform) {
    const decode = platform === 'WEB' ? await (0, jwt_jwe_1.verifyEncryptedToken)(token) : platform === "MOBILE-APP" ? (0, auth_1.verifyAccessToken)(token) : null; // No await here if it's not async
    if (!decode)
        return null;
    return await prisma_1.default.user.findUnique({
        where: { id: decode.userId, isActive: true },
        select: {
            id: true,
            warehouseId: true,
            userType: true,
            partnerId: true
        }
    });
}
