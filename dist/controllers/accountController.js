"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPasswordWithNewPassword = void 0;
exports.handleResetPassword = handleResetPassword;
exports.handleSendVerification = handleSendVerification;
exports.handleResendOtpVerification = handleResendOtpVerification;
exports.AccountCreationResendOtp = AccountCreationResendOtp;
exports.verifyOtpAccountCreation = verifyOtpAccountCreation;
exports.verifyOtp = verifyOtp;
exports.verifyUserToken = verifyUserToken;
exports.verifyPasswordResetToken = verifyPasswordResetToken;
exports.resetWithNewPassword = resetWithNewPassword;
const auth_service_1 = require("../services/auth.service");
const prisma_1 = __importDefault(require("../lib/prisma"));
const crypto_1 = __importDefault(require("crypto"));
const zod_1 = require("zod");
const auth_1 = require("../utils/auth");
const resestSchema = zod_1.z.object({
    email: zod_1.z.string().email({ message: 'Invalid email formate' })
});
const resetPassSchema = zod_1.z.object({
    password: zod_1.z.string()
        .min(8, { message: 'Password must be at least 8 characters long' }),
    confirmPassword: zod_1.z.string()
})
    .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
});
// reset password with newPassword, confirmPassword, email and token
const resetPassMObileSchema = zod_1.z.object({
    password: zod_1.z.string()
        .min(8, { message: 'Password must be at least 8 characters long' }),
    confirmPassword: zod_1.z.string(),
    verificationToken: zod_1.z.string(),
    email: zod_1.z.string().email({ message: 'Invalid email formate' })
}).refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
});
async function handleResetPassword(req, res) {
    const token = crypto_1.default.randomBytes(32).toString('hex');
    const { email } = resestSchema.parse(req.body);
    try {
        const existedUser = await prisma_1.default.user.findUnique({ where: { email }, select: { id: true } });
        if (!existedUser) {
            return res.status(400).json({ error: 'This Email not Exist in system' });
        }
        await prisma_1.default.$transaction(async (tx) => {
            await tx.passwordResetToken.create({
                data: {
                    userId: existedUser === null || existedUser === void 0 ? void 0 : existedUser.id,
                    token,
                    expiresAt: new Date(Date.now() + 3600000), // 1 hour from now
                },
            });
            await (0, auth_service_1.sendResetPasswordEmail)(email, token);
        }, {
            maxWait: 10000,
            timeout: 15000
        });
        res.json({ message: 'Password reset email sent' });
    }
    catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
        res.status(400).json({ error: errorMessage });
    }
}
async function handleSendVerification(req, res, email, userId) {
    const token = crypto_1.default.randomBytes(32).toString('hex');
    try {
        await prisma_1.default.$transaction(async (tx) => {
            await tx.verificationToken.create({
                data: {
                    userId,
                    token,
                    expiresAt: new Date(Date.now() + 3600000), // 1 hour from now
                },
            });
            await (0, auth_service_1.sendVerificationEmail)(tx, userId, email, token);
        });
        res.json({ message: 'Verification email sent' });
    }
    catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
        res.status(400).json({ error: errorMessage });
    }
}
// sent OTP verifications
async function handleResendOtpVerification(req, res) {
    const email = req.body.email;
    const user = await prisma_1.default.user.findUnique({ where: { email } });
    if (!user) {
        return res.status(400).json({ message: 'this User "' + email + '" does not exist' });
    }
    const userId = user.id;
    const genOtp = Math.floor(100000 + Math.random() * 900000);
    try {
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + 10);
        const verificationToken = (0, auth_1.generateOtpToken)(userId);
        await prisma_1.default.$transaction(async (tx) => {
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
            await (0, auth_service_1.sendOtpEmail)(email, genOtp.toString());
        }, {
            // time out after 20 seconds
            timeout: 20000,
            maxWait: 20000
        });
        res.json({ message: 'Verification email sent' });
    }
    catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
        res.status(400).json({ message: errorMessage });
    }
}
// resent
async function AccountCreationResendOtp(req, res) {
    const email = req.body.email;
    const user = await prisma_1.default.user.findUnique({ where: { email } });
    if (!user) {
        return res.status(400).json({ message: 'this User "' + email + '" does not exist' });
    }
    const userId = user.id;
    const genOtp = Math.floor(100000 + Math.random() * 900000);
    try {
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + 10);
        const verificationToken = (0, auth_1.generateOtpToken)(userId);
        await prisma_1.default.$transaction(async (tx) => {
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
            await (0, auth_service_1.sendOtpEmail)(email, genOtp.toString());
        }, {
            // time out after 20 seconds
            timeout: 20000,
            maxWait: 20000
        });
        res.status(200).json({ token: verificationToken });
    }
    catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
        res.status(400).json({ message: errorMessage });
    }
}
// verify otp account creation
async function verifyOtpAccountCreation(req, res) {
    try {
        const { otp } = req.body;
        const { email } = req.body;
        const { token } = req.body;
        const user = await prisma_1.default.user.findUnique({ where: { email } });
        if (!user) {
            return res.status(400).json({ message: 'Account does not exist' });
        }
        const userId = user.id;
        const verification = await prisma_1.default.otpVerification.findFirst({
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
        if (!(0, auth_1.verifyOtpToken)(token)) {
            return res.status(400).json({ message: 'The session has expired, send a new OTP' });
        }
        await prisma_1.default.$transaction(async (tx) => {
            // update user to isVerified true
            await tx.user.update({
                where: { id: userId },
                data: { isVerified: true },
            });
            await tx.otpVerification.delete({
                where: { verificationToken: verification.verificationToken },
            });
        });
        await (0, auth_service_1.accountVerifiedEmail)(email);
        return res.json({ message: 'Account verified successfully' });
    }
    catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
        res.status(400).json({ message: errorMessage });
    }
}
// verify sent Otp
async function verifyOtp(req, res) {
    try {
        const { otp } = req.body;
        const { email } = req.body;
        const { otpType } = req.body;
        const user = await prisma_1.default.user.findUnique({ where: { email } });
        if (!user) {
            return res.status(400).json({ message: 'Account does not exist' });
        }
        const userId = user.id;
        const verification = await prisma_1.default.otpVerification.findFirst({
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
        if (!(0, auth_1.verifyOtpToken)(verification.verificationToken)) {
            return res.status(400).json({ message: 'The session has expired, send a new OTP' });
        }
        console.log(verification.verificationToken);
        console.log((0, auth_1.verifyAccessToken)(verification.verificationToken.toString()));
        if (otpType !== "RESET") {
            await prisma_1.default.$transaction(async (tx) => {
                // update user to isVerified true
                await tx.user.update({
                    where: { id: userId },
                    data: { isVerified: true },
                });
                await tx.otpVerification.delete({
                    where: { verificationToken: verification.verificationToken },
                });
            });
            await (0, auth_service_1.accountVerifiedEmail)(email);
            return res.json({ message: 'Account verified successfully' });
        }
        res.json({ message: 'OTP verified successfully', verification_token: verification.verificationToken });
    }
    catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
        res.status(400).json({ message: errorMessage });
    }
}
async function verifyUserToken(req, res) {
    const { token } = req.query;
    try {
        const verificationToken = await prisma_1.default.verificationToken.findUnique({
            where: { token },
        });
        if (!verificationToken) {
            return res.status(400).json({ error: 'Invalid or expired token' });
        }
        // check if token is expired
        if (verificationToken.expiresAt < new Date()) {
            return res.status(400).json({ error: 'Invalid or expired token' });
        }
        await prisma_1.default.user.update({
            where: { id: verificationToken.userId },
            data: { isActive: true },
        });
        await prisma_1.default.verificationToken.delete({
            where: { token },
        });
        res.json({ message: 'User verified successfully' });
    }
    catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
        res.status(400).json({ error: errorMessage });
    }
}
async function verifyPasswordResetToken(req, res) {
    const { token } = req.query;
    if (typeof token !== 'string') {
        return res.status(400).json({ error: 'Invalid or expired token' });
    }
    try {
        const passwordResetToken = await prisma_1.default.passwordResetToken.findUnique({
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
    }
    catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
        res.status(400).json({ error: errorMessage });
    }
}
async function resetWithNewPassword(req, res) {
    try {
        const { password, confirmPassword } = resetPassSchema.parse(req.body);
        const { token } = req.params;
        const passwordResetToken = await prisma_1.default.passwordResetToken.findUnique({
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
        const user = await prisma_1.default.user.findUnique({
            where: { id: passwordResetToken.userId },
        });
        if (!user) {
            return res.status(400).json({ error: 'User not found' });
        }
        await prisma_1.default.$transaction(async (tx) => {
            const newpass = await (0, auth_1.hashPassword)(password);
            await tx.user.update({
                where: { id: passwordResetToken.userId },
                data: { password: newpass },
            });
            await tx.passwordResetToken.delete({
                where: { token },
            });
        });
        await (0, auth_service_1.sendPasswordResetSuccessEmail)(user.email);
        res.json({ message: 'Password reset successfully' });
    }
    catch (err) {
        const errorMessage = err instanceof zod_1.z.ZodError ? err.errors[0].message : 'An unknown error occurred';
        res.status(400).json({ error: errorMessage });
    }
}
// reset with new password, confirmPassword, email and token
const resetPasswordWithNewPassword = async (req, res) => {
    try {
        const { password, confirmPassword, verificationToken, email } = resetPassMObileSchema.parse(req.body);
        const verification = await prisma_1.default.otpVerification.findFirst({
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
        if (!(0, auth_1.verifyOtpToken)(verification.verificationToken)) {
            return res.status(400).json({ message: 'The session has expired, send a new OTP' });
        }
        if (password !== confirmPassword) {
            return res.status(400).json({ error: 'Passwords do not match' });
        }
        const user = await prisma_1.default.user.findUnique({
            where: { email },
        });
        if (!user) {
            return res.status(400).json({ error: 'User not found' });
        }
        const hashedPassword = await (0, auth_1.hashPassword)(password);
        await prisma_1.default.$transaction(async (tx) => {
            await tx.user.update({
                where: { id: user.id },
                data: { password: hashedPassword },
            });
            await tx.otpVerification.delete({
                where: { verificationToken },
            });
        });
        await (0, auth_service_1.sendPasswordResetSuccessEmail)(email);
        res.json({ message: 'Password reset successfully' });
    }
    catch (err) {
        const errorMessage = err instanceof zod_1.z.ZodError ? err.errors[0].message : 'An unknown error occurred';
        res.status(400).json({ message: errorMessage });
    }
};
exports.resetPasswordWithNewPassword = resetPasswordWithNewPassword;
