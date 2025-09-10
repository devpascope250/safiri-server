import { Response, Request, NextFunction } from 'express';
import prisma from '../lib/prisma';
import { verifyAccessToken } from '../utils/auth';
import { UserType } from '@prisma/client';
import { verifyEncryptedToken } from '../utils/jwt-jwe';

// Extend Express Request interface to include 'user'
declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string;
                firstName: string;
                lastName: string;
                profilePicture: string;
                email: string;
                userType: UserType;
                partner?: {
                    id: string;
                },
                warehouseId?: string;
                platform: string;
                authToken: string;
                // assignedWarehouseStaff?: {
                //     warehouse: {
                //         id: string;
                //         name: string;
                //     }
                // }
            };
        }
    }
}

// Define the possible user types
const authType = ['CLIENT', 'ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF', 'CARRIER','DRIVER'] as const;
type AuthType = typeof authType[number]; // This creates a union type of the array values

export function authMiddleware(allowedRoles: AuthType[]) {
    return async (req: Request, res: Response, next: NextFunction) => {
        // use token from cookies exist or use authorization header by Bearer token
        const token = req.cookies.log_token || req.headers.authorization?.split(' ')[1];
        // If no token is found, return unauthorized
        if (!token) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        // check X-Platform from header
        if (!req.headers['x-platform']) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        const decode = req.headers['x-platform'] === "WEB" ? await verifyEncryptedToken(token) : req.headers['x-platform'] === "MOBILE-APP" ? verifyAccessToken(token) : verifyAccessToken(token);
        if (!decode) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        try {
            const user = await prisma.user.findUnique({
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
            if (!allowedRoles.includes(user.userType as AuthType)) {
                return res.status(403).json({ message: 'Forbidden' });
            }

            // Attach user to request for use in subsequent middleware/route handlers
            req.user = {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                profilePicture: user.profilePicture ? `${process.env.BACKEND_URL}/images/${user.profilePicture}` : '',
                email: user.email,
                userType: user.userType,
                ...(user.warehouseId ? { warehouseId: user.warehouseId } : {}),
                ...(user.partner ? { partner: user.partner } : {}),
                platform: req.headers['x-platform'] as string,
                authToken: token,
            };
            next();
        } catch (error) {
            console.error(error);
            return res.status(500).json({ message: 'Internal Server Error' });
        }
    };
}




// authUtils.ts
export async function verifyIoUserToken(token: string, platform: string) {
  const decode = platform === 'WEB' ? await verifyEncryptedToken(token) : platform === "MOBILE-APP" ? verifyAccessToken(token) : null; // No await here if it's not async
  if (!decode) return null;

  return await prisma.user.findUnique({
    where: { id: decode.userId, isActive: true },
    select: {
      id: true,
      warehouseId: true,
      userType: true,
      partnerId: true
    }
  });
}
