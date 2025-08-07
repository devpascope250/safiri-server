import { Request, Response } from 'express';
import { accountVerifiedEmail, sendOtpEmail, sendPasswordResetSuccessEmail, sendResetPasswordEmail, sendVerificationEmail } from '../services/auth.service';
import prisma from '../lib/prisma';
import crypto from 'crypto';
import { z } from 'zod';
import { generateOtpToken, hashPassword, verifyAccessToken, verifyOtpToken } from '../utils/auth';
const resestSchema = z.object({
  email: z.string().email({ message: 'Invalid email formate' })
});

const resetPassSchema = z.object({
  password: z.string()
    .min(8, { message: 'Password must be at least 8 characters long' }),
  confirmPassword: z.string()
})
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });


// reset password with newPassword, confirmPassword, email and token
const resetPassMObileSchema = z.object({
  password: z.string()
    .min(8, { message: 'Password must be at least 8 characters long' }),
  confirmPassword: z.string(),
  verificationToken: z.string(),
  email: z.string().email({ message: 'Invalid email formate' })
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export async function handleResetPassword(req: Request, res: Response) {
  const token = crypto.randomBytes(32).toString('hex');
  const { email } = resestSchema.parse(req.body);

  try {
    const existedUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (!existedUser) {
      return res.status(400).json({ error: 'This Email not Exist in system' });
    }

    await prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.create({
        data: {
          userId: existedUser?.id,
          token,
          expiresAt: new Date(Date.now() + 3600000), // 1 hour from now
        },
      });
      await sendResetPasswordEmail(email, token);
    }, {
      maxWait: 10000,
      timeout: 15000
    });
    res.json({ message: 'Password reset email sent' });
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
    res.status(400).json({ error: errorMessage });
  }
}

export async function handleSendVerification(req: Request, res: Response, email: string, userId: string) {
  const token = crypto.randomBytes(32).toString('hex');
  try {
    await prisma.$transaction(async (tx) => {
      await tx.verificationToken.create({
        data: {
          userId,
          token,
          expiresAt: new Date(Date.now() + 3600000), // 1 hour from now
        },
      });
      await sendVerificationEmail(tx, userId, email, token);
    });
    res.json({ message: 'Verification email sent' });
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
    res.status(400).json({ error: errorMessage });
  }
}


// sent OTP verifications


export async function handleResendOtpVerification(req: Request, res: Response) {
  const email = req.body.email;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return res.status(400).json({ message: 'this User "' + email + '" does not exist' });
  }
  const userId = user.id;
  const genOtp = Math.floor(100000 + Math.random() * 900000);
  try {
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 10);
    const verificationToken = generateOtpToken(userId);
    await prisma.$transaction(async (tx) => {
      await tx.otpVerification.deleteMany({
        where: { userId }
      });

      await tx.otpVerification.create({
        data: {
          userId,
          otp: genOtp.toString(),
          verificationToken: verificationToken,
          expiresAt: expiresAt,
        },
      });
      await sendOtpEmail(email, genOtp.toString());
    },
      {
        // time out after 20 seconds
        timeout: 20000,
        maxWait: 20000
      });
      
      res.json({ message: 'Verification email sent' });

  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
    res.status(400).json({ message: errorMessage });
  }
}

// resent

export async function AccountCreationResendOtp(req: Request, res: Response) {
  const email = req.body.email;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return res.status(400).json({ message: 'this User "' + email + '" does not exist' });
  }
  const userId = user.id;
  const genOtp = Math.floor(100000 + Math.random() * 900000);
  try {
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 10);
    const verificationToken = generateOtpToken(userId);
    await prisma.$transaction(async (tx) => {
      await tx.otpVerification.deleteMany({
        where: { userId }
      });

      await tx.otpVerification.create({
        data: {
          userId,
          otp: genOtp.toString(),
          verificationToken: verificationToken,
          expiresAt: expiresAt,
        },
      });
      await sendOtpEmail(email, genOtp.toString());
    },
      {
        // time out after 20 seconds
        timeout: 20000,
        maxWait: 20000
      });

      res.status(200).json({ token: verificationToken });
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
    res.status(400).json({ message: errorMessage });
  }
}

// verify otp account creation

export async function verifyOtpAccountCreation(req: Request, res: Response) {
  
  try {
    const { otp } = req.body;
    const { email } = req.body;
    const { token } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(400).json({ message: 'Account does not exist' });
    }
    const userId = user.id;
    const verification = await prisma.otpVerification.findFirst({
      where: {
        userId,
        otp,
        expiresAt: {
          gt: new Date(),
        },
      },
    });

    if (!verification) {
      return res.status(400).json({ message: 'OTP is invalid or has expired, send new OTP' });
    }
    if (!verifyOtpToken(token)) {
      return res.status(400).json({ message: 'The session has expired, send a new OTP' });
    }
      await prisma.$transaction(async (tx) => {
        // update user to isVerified true
        await tx.user.update({
          where: { id: userId },
          data: { isVerified: true },
        });
        await tx.otpVerification.delete({
          where: { verificationToken: verification.verificationToken },
        });
      });

      await accountVerifiedEmail(email);
      return res.json({ message: 'Account verified successfully' });

  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
    res.status(400).json({ message: errorMessage });
  }

}

// verify sent Otp

export async function verifyOtp(req: Request, res: Response) {
  try {
    const { otp } = req.body;
    const { email } = req.body;
    const { otpType } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(400).json({ message: 'Account does not exist' });
    }
    const userId = user.id;

    const verification = await prisma.otpVerification.findFirst({
      where: {
        userId,
        otp,
        expiresAt: {
          gt: new Date(),
        },
      },
    });
    if (!verification) {
      return res.status(400).json({ message: 'OTP is invalid or has expired, send new OTP' });
    }
    if (!verifyOtpToken(verification.verificationToken)) {
      return res.status(400).json({ message: 'The session has expired, send a new OTP' });
    }
    console.log(verification.verificationToken);
    console.log(verifyAccessToken(verification.verificationToken.toString()));

    if (otpType !== "RESET") {
      await prisma.$transaction(async (tx) => {
        // update user to isVerified true
        await tx.user.update({
          where: { id: userId },
          data: { isVerified: true },
        });
        await tx.otpVerification.delete({
          where: { verificationToken: verification.verificationToken },
        });
      });

      await accountVerifiedEmail(email);
      return res.json({ message: 'Account verified successfully' });
    }
    res.json({ message: 'OTP verified successfully', verification_token: verification.verificationToken });
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
    res.status(400).json({ message: errorMessage });
  }

}

export async function verifyUserToken(req: Request, res: Response) {
  const { token } = req.query as any;
  try {
    const verificationToken = await prisma.verificationToken.findUnique({
      where: { token },
    });
    if (!verificationToken) {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }

    // check if token is expired
    if (verificationToken.expiresAt < new Date()) {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }
    await prisma.user.update({
      where: { id: verificationToken.userId },
      data: { isActive: true },
    });
    await prisma.verificationToken.delete({
      where: { token },
    });
    res.json({ message: 'User verified successfully' });
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
    res.status(400).json({ error: errorMessage });
  }
}

export async function verifyPasswordResetToken(req: Request, res: Response) {
  const { token } = req.query;
  if (typeof token !== 'string') {
    return res.status(400).json({ error: 'Invalid or expired token' });
  }
  try {
    const passwordResetToken = await prisma.passwordResetToken.findUnique({
      where: { token },
    });
    if (!passwordResetToken) {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }
    // check if token is expired
    if (passwordResetToken.expiresAt < new Date()) {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }

    res.json({ message: 'Token verified successfully' });
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
    res.status(400).json({ error: errorMessage });
  }
}

export async function resetWithNewPassword(req: Request, res: Response) {

  try {
    const { password, confirmPassword } = resetPassSchema.parse(req.body);
    const { token } = req.params;
    const passwordResetToken = await prisma.passwordResetToken.findUnique({
      where: { token },
      select: { userId: true, expiresAt: true },
    });

    if (!passwordResetToken) {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }

    // check if expired

    if (passwordResetToken.expiresAt < new Date()) {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }

    // get user email
    const user = await prisma.user.findUnique({
      where: { id: passwordResetToken.userId },
    });

    if (!user) {
      return res.status(400).json({ error: 'User not found' });
    }

    await prisma.$transaction(async (tx) => {
      const newpass = await hashPassword(password);
      await tx.user.update({
        where: { id: passwordResetToken.userId },
        data: { password: newpass },
      });
      await tx.passwordResetToken.delete({
        where: { token },
      });
    });
    await sendPasswordResetSuccessEmail(user.email);
    res.json({ message: 'Password reset successfully' });
  } catch (err) {
    const errorMessage = err instanceof z.ZodError ? err.errors[0].message : 'An unknown error occurred';
    res.status(400).json({ error: errorMessage });
  }
}

// reset with new password, confirmPassword, email and token

export const resetPasswordWithNewPassword = async (req: Request, res: Response) => {
  try {
    const { password, confirmPassword, verificationToken, email } = resetPassMObileSchema.parse(req.body);
    const verification = await prisma.otpVerification.findFirst({
      where: {
        verificationToken: verificationToken,
        user: { email: email },
        expiresAt: {
          gt: new Date(),
        },
      },
    });
    if (!verification) {
      return res.status(400).json({ message: 'Invalid or expired verification token' });
    }
    if (!verifyOtpToken(verification.verificationToken)) {
      return res.status(400).json({ message: 'The session has expired, send a new OTP' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match' });
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(400).json({ error: 'User not found' });
    }

    const hashedPassword = await hashPassword(password);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      });
      await tx.otpVerification.delete({
        where: { verificationToken },
      });
    });

    await sendPasswordResetSuccessEmail(email);
    res.json({ message: 'Password reset successfully' });
  } catch (err) {
    const errorMessage = err instanceof z.ZodError ? err.errors[0].message : 'An unknown error occurred';
    res.status(400).json({ message: errorMessage });
  }
};
