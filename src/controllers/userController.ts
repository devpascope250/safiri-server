import { Response, Request } from 'express';
import prisma from '../lib/prisma';
import { Prisma, UserType } from '@prisma/client';
import { clearAuthCookies, generateAccessToken, generateOtpToken, generateRefreshToken, hashPassword, setAuthCookies, verifyPassword, verifyRefreshToken } from '../utils/auth';
import { generateEncryptedToken } from '../utils/jwt-jwe';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import crypto from 'crypto';
import { sendOtpEmail, sendVerificationEmail } from '../services/auth.service';
import { deleteImage, imageFileExists } from '../utils/paths';
export const userLogin = async (req: Request, res: Response,) => {
  const loginSchema = z.object({
    email: z.string({ message: "Invalid username" }),
    password: z.string({message: 'password id required'})
  });
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: {
        email: email
      }
    });

    if (!user || !user.password) {
      return res.status(404).json({ message: "Your Account not exist, try to Register now." });
    }
    const verify = await verifyPassword(password, user.password);
    if (!verify) {
      return res.status(401).json({ message: "Invalid password" });
    }
    if (!user.isActive) {
      return res.status(401).json({ message: "User is not active" })
    }
    if (user.isOnline && user.deviceId && user.deviceId !== req.cookies.deviceId) {
      return res.status(401).json({ message: "User is already logged in from another device" });
    }

    if(!user.isVerified){
      return res.status(401).json({ message: "Please verify your email account" });
    }

    // device id
    // const deviceId = uuidv4();
    // setCertainCookie(res, 'deviceId', deviceId);

    // Generate and set token immediately
    const genToken: string = await generateEncryptedToken(user.id);
    // const genRefreshToken: string  = generateRefreshToken(user.id);
    // setAuthCookies(res, genToken, genRefreshToken);

    // Then do the transaction
    await prisma.$transaction(async (tx) => {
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
          userIp: req.ip ?? '',
          entityId: user.id,
          entityType: "user",
          browser: req.headers['user-agent'] ?? '',
        }
      });
    });

    res.status(200).json({
      id: user.id,
      email: user.email,
      token: genToken,
      userType: user.userType
    });
  } catch (error) {
    if(error instanceof z.ZodError){
      return res.status(400).json({ message: error.errors[0].message });
    }
    console.log(error);
    res.status(500).json({ message: "Internal server error" });
  }
}

// mobile App login
export const mobileAppLogin = async (req: Request, res: Response,) => {  
  const loginSchema = z.object({
    email: z.string({ message: "Invalid username" }),
    password: z.string({ message: 'Password is required'})
  });
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: {
        email: email
      }
    });

    if (!user || !user.password) {
      return res.status(404).json({ message: "Your Account not exist, try to Register now." });
    }
    const verify = await verifyPassword(password, user.password);
    if (!verify) {
      return res.status(401).json({ message: "Incorrect password" });
    }
    if (!user.isActive) {
      return res.status(401).json({ message: "Your account is not Active, call admin",  })
    }

     if(!user.isVerified){
      return res.status(401).json({ message: "ACCOUNT_IS_NOT_VERIFIED" });
    }
    
    const genAccessToken = generateAccessToken(user.id);
    const genRefreshToken = generateRefreshToken(user.id);
    
  // Then do the transaction
    await prisma.$transaction(async (tx) => {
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
          userIp: req.ip ?? '',
          entityId: user.id,
          entityType: "user",
          browser: req.headers['user-agent'] ?? '',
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
  } catch (error) {
    if(error instanceof z.ZodError){
      return res.status(400).json({ message: error.errors[0].message });
    }
    console.log(error);
    res.status(500).json({ message: "Internal server error" });
  }
}

// mobile refresh token
export const mobileRefreshToken = async (req: Request, res: Response,) => {
  // get refresh token from header 
  const refreshToken = req.headers.authorization?.split(' ')[1];
  if (!refreshToken) {
    return res.status(401).json({ message: "Refresh token is required" });
  }
  try {
    const decoded = verifyRefreshToken(refreshToken);
    const user = await prisma.user.findUnique({
      where: {
        id: decoded?.userId
      }
    });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      user_id: user.id,
      email: user.email,
      access_token: generateAccessToken(user.id),
      refresh_token: generateRefreshToken(user.id),
      user_type: user.userType,
      first_name: user.firstName,
      last_name: user.lastName,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Internal server error" });
  }
}
    



// register new user
const registerSchema = z.object({
  email: z.string().email({ message: "Invalid email" }),
  password: z.string().min(8, { message: "Password must be at least 8 characters long" }),
  firstName: z.string().min(2, { message: "First name must be at least 2 characters long" }),
  lastName: z.string().min(2, { message: "Last name must be at least 2 characters long" }),
  phone: z.string().min(10, { message: "Phone number must be at least 10 characters long" }),
  confirmPassword: z.string().min(8, { message: "Password must be at least 8 characters long" }),
  profilePicture: z.string().optional(),
  userType: z.string().optional()
})
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"]
  });

const partnerRegisterSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters long" }),
  contactEmail: z.string().email({ message: "Invalid email" }),
  contactPhone: z.string().min(10, { message: "Phone number must be at least 10 characters long" }),
  tinNumber: z.string().optional(),
  logoUrl: z.string().optional(),
  status: z.string().optional()
})

const mobileUserRegisterSchema = z.object({
  email: z.string().email({ message: "Invalid email" }),
  password: z.string().min(8, { message: "Password must be at least 8 characters long" }),
  confirmPassword: z.string().min(8, { message: "Password must be at least 8 characters long" }),
  firstName: z.string().min(2, { message: "First name must be at least 2 characters long" }),
  lastName: z.string().min(2, { message: "Last name must be at least 2 characters long" }),
  phone: z.string().min(10, { message: "Phone number must be at least 10 characters long" }),
  city: z.string().optional(),
  country: z.string().optional(),
  address: z.string().optional(),
  userType: z.nativeEnum(UserType).optional()
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"]
});
export const userRegister = async (req: Request, res: Response) => {
  try {
    const validatedData = registerSchema.parse(req.body);
    const partnerValidatedData = partnerRegisterSchema.parse(req.body);

    const files = req.files as {
      profilePicture?: Express.Multer.File[];
      logo?: Express.Multer.File[];
    };

    const profilePicPath = files?.profilePicture?.[0]?.filename ?? null;
    const partnerLogoPath = files?.logo?.[0]?.filename ?? null;

    // check email exist
    const emailExist = await prisma.user.findUnique({
      where: {
        email: validatedData.email
      }
    });
    if (emailExist) {
      return res.status(400).json({ message: "Email already exist" });
    }
    await prisma.$transaction(async (tx) => {
      const hashPass = await hashPassword(validatedData.password);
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
              email: validatedData.email,
              userType: (validatedData?.userType as any) ?? ('CLIENT' as any),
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
      const token = crypto.randomBytes(32).toString('hex');
      await sendVerificationEmail(tx, id, validatedData.email, token);
    },
      {
        maxWait: 10000,
        timeout: 15000,
      });
    res.status(201).json({ message: 'User and Partner created successfully' });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ message: err.errors[0].message });
    }

    console.error(err);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

// mobile user create Account
export const mobileUserRegister = async (req: Request, res: Response) => {
  try {
    const usermobilereg = mobileUserRegisterSchema.parse(req.body);

    // check email exist
    const emailExist = await prisma.user.findUnique({
      where: {
        email: usermobilereg.email
      }
    });
    if (emailExist) {
      return res.status(400).json({ message: "Email already exist" });
    }
    var verfyToken = '';
    await prisma.$transaction(async (tx) => {
      const hashPass = await hashPassword(usermobilereg.password);
      const userCreation = await tx.user.create({
        data: {
              email: usermobilereg.email,
              userType: usermobilereg.userType ?? ('CLIENT' as any),
              password: hashPass as any,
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
      const verificationToken = generateOtpToken(userCreation.id);

      await tx.otpVerification.create({
        data: {
          verificationToken: verificationToken,
          otp: genOtp.toString(),
          expiresAt: expiration,
          userId: userCreation.id,
        },
      });
      await sendOtpEmail(userCreation.email, genOtp.toString());
      verfyToken=verificationToken;      
    },
      {
        maxWait: 10000,
        timeout: 15000,
      });
    res.status(201).json({token: verfyToken.toString()});
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ message: err.errors[0].message });
    }

    console.error(err);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

// upadate user profile
const updateProfileSchema = z.object({
  firstName: z.string().min(2, { message: "First name must be at least 2 characters long" }),
  lastName: z.string().min(2, { message: "Last name must be at least 2 characters long" }),
});

// change passowrds

const updatePasswords = z.object({
  currentPassword: z.string({ message: "Please provide current password" }),
  password: z.string().min(8, { message: "Password must be at least 8 characters long" }),
  confirmPassword: z.string().min(8, { message: "Password must be at least 8 characters long" }),
})
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"]
  });


export const updateUserProfile = async (req: Request, res: Response) => {
  try {
    const id = req.user?.id;
    const { firstName, lastName } = updateProfileSchema.parse(req.body);
    await prisma.$transaction(async (tx) => {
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
          browser: req.headers['user-agent'] as string,
          userIp: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '',
          entityId: id as string,
          entityType: 'USER',
          oldData: JSON.stringify(getOldData),
          newData: JSON.stringify({ firstName, lastName }),
        },
      });
    });
    res.status(200).json({ message: 'User profile updated successfully' });
  } catch (err) {
    console.log(err);
    if (err instanceof z.ZodError) {
     res.status(400).json({ message: err.errors[0].message });
    } else {
      res.status(500).json({ message: 'Internal server error' });
    }

  }
}

// update user passwords
export const updateUserPassword = async (req: Request, res: Response) => {
  try {
    const id = req.user?.id;
    const {currentPassword, password } = updatePasswords.parse(req.body);
    // verify current password
    const user = await prisma.user.findUnique({
      where: {
        id: id,
      },
    });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    if(!await verifyPassword(currentPassword, user?.password as string)){
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    
    const hashPass = await hashPassword(password);
    // check is old password and new password are same
    if(await verifyPassword(password, user?.password as string)){
      return res.status(400).json({ message: 'New password cannot be same as old password' });
    }    
    await prisma.$transaction(async (tx) => {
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
          browser: req.headers['user-agent'] as string,
          userIp: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '',
          entityId: id as string,
          entityType: 'USER',
          oldData: JSON.stringify(getOldData),
          newData: JSON.stringify({ password: hashPass }),
        },
      });
    });
    res.status(200).json({ message: 'User password updated successfully' });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ message: err.errors[0].message });
    } else {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
}

export const changeProfilePicture = async (req: Request, res: Response) => {
  try {
    const files = req.files as {
      profilePicture?: Express.Multer.File[];
    }
    if (!files.profilePicture) {
      return res.status(400).json({ message: 'Profile picture is required' })
    }

    const id = req.user?.id;
    const profilePicPath = files.profilePicture[0].filename ?? null;
    // get existed image
    const existedImage = await prisma.user.findUnique({
      where: {
        id: id,
      },
      select: {
        profilePicture: true,
      },
    });
    if (imageFileExists(existedImage?.profilePicture as string)) {
      deleteImage(existedImage?.profilePicture as string);
    }
    await prisma.user.update({
      where: {
        id: id,
      },
      data: {
        profilePicture: profilePicPath,
      },
    })
    res.status(200).json({
      message: 'Profile picture updated successfully'
    })
  } catch (err) {
    console.log(err);
  }
}

export const getProfile = async (req: Request, res: Response) => {
  try {
    // BACKEND_URL
    const id = req.user?.id;
    const user = await prisma.user.findUnique({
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
  } catch (err) {
    console.error(err);
  }
}

export const isAuthenticated = async (req: Request, res: Response) => {
  res.status(200).json(req.user);
}

export const userLogout = async (req: Request, res: Response) => {
  try {
    const id = req.user?.id;
    if (!id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    // Get client IP address (handling various header scenarios)
    const userIp = req.headers['x-forwarded-for'] ||
      req.socket?.remoteAddress ||
      'unknown';

    // Convert IP to string in case it's an array
    const ipAddress = Array.isArray(userIp) ? userIp[0] : String(userIp);
    await prisma.$transaction(async (tx) => {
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

    clearAuthCookies(res);
    res.status(200).json({ message: 'User logged out successfully' });

  } catch (err) {
    console.error('Logout error:', err);

    // More specific error handling
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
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