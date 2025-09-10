"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendResetPasswordEmail = sendResetPasswordEmail;
exports.sendVerificationEmail = sendVerificationEmail;
exports.accountVerifiedEmail = accountVerifiedEmail;
exports.sendOtpEmail = sendOtpEmail;
exports.sendPasswordResetSuccessEmail = sendPasswordResetSuccessEmail;
const mailer_1 = require("../utils/mailer");
async function sendResetPasswordEmail(email, token) {
    const resetLink = `${process.env.CLIENT_URL}/auth/reset-password/${token}/token`;
    const html = `
    <h3>Password Reset</h3>
    <p>Click below to reset your password:</p>
    <a href="${resetLink}">Reset Password</a>
  `;
    await (0, mailer_1.sendEmail)(email, 'Reset your password', html);
}
async function sendVerificationEmail(prisma, userId, email, token) {
    await prisma.verificationToken.create({
        data: {
            userId,
            token,
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24hr
        },
    });
    const verifyLink = `${process.env.CLIENT_URL}/auth/verify-account/${token}/token`;
    const html = `
    <h3>Email Verification</h3>
    <p>Click the link below to verify your account:</p>
    <a href="${verifyLink}">Verify Account</a>
  `;
    await (0, mailer_1.sendEmail)(email, 'Verify your email', html);
}
// account has been verified well
async function accountVerifiedEmail(email) {
    const html = `
    <h3>Account Verified</h3>
    <p>Your account has been successfully verified.</p>
  `;
    await (0, mailer_1.sendEmail)(email, 'Account Verified', html);
}
// send otp email
async function sendOtpEmail(email, otp) {
    const html = `
    <h3>OTP Verification</h3>
    <p>Your OTP is: ${otp}</p>
  `;
    await (0, mailer_1.sendEmail)(email, 'OTP Verification', html);
}
async function sendPasswordResetSuccessEmail(email) {
    const html = `
    <h3>Password Reset Successful</h3>
    <p>Your password has been successfully reset.</p>
  `;
    await (0, mailer_1.sendEmail)(email, 'Password Reset Successful', html);
}
