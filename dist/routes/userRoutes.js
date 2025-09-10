"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const userController = __importStar(require("../controllers/userController"));
const partnerControler = __importStar(require("../controllers/partnerController"));
const upload_1 = require("../middlewares/upload");
const accountController_1 = require("../controllers/accountController");
const authMiddleware_1 = require("../middlewares/authMiddleware");
const router = express_1.default.Router();
router.get('/check/auth', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'CLIENT', 'ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), userController.isAuthenticated);
router.post('/register', userController.userRegister);
router.post('/login', userController.userLogin);
router.get('/verify-account', accountController_1.verifyUserToken);
router.post('/reset-password', accountController_1.handleResetPassword);
router.get('/reset-password', accountController_1.verifyPasswordResetToken);
router.post('/reset-with-new-password/:token', accountController_1.resetWithNewPassword);
router.post('/update-profile', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'CLIENT', 'ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), userController.updateUserProfile);
router.post('/change-profile', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'CLIENT', 'ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), upload_1.uploadUserAndPartnerImages, userController.changeProfilePicture);
// change password
router.post('/change-password', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'CLIENT', 'ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), userController.updateUserPassword);
router.get('/get-profile', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'CLIENT', 'ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), userController.getProfile);
router.post('/logout', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'CLIENT', 'ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), userController.userLogout);
// partner routes
router.post('/partner/register', (0, authMiddleware_1.authMiddleware)(['ADMIN']), upload_1.uploadUserAndPartnerImages, partnerControler.RegisterNewPartner);
router.get('/partners/all', (0, authMiddleware_1.authMiddleware)(['ADMIN']), partnerControler.getAllPartners);
router.put('/partner/update/:id', (0, authMiddleware_1.authMiddleware)(['ADMIN']), upload_1.uploadUserAndPartnerImages, partnerControler.updatePartner);
router.get('/partners/:userType/type', (0, authMiddleware_1.authMiddleware)(['ADMIN']), partnerControler.getPartnerByUserType);
// partner staff routes
router.get('/partners/partners-staff/all', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN']), partnerControler.getAllPartnerStaff);
router.post('/partner/staff/register', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN']), upload_1.uploadUserAndPartnerImages, partnerControler.RegisterNewPartnerStaff);
router.put('/partner/staff/update/:id', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN']), upload_1.uploadUserAndPartnerImages, partnerControler.updatePartnerStaff);
// delete partner staff
router.delete('/partner/staff/delete/:id', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN']), partnerControler.deleteStaffPartner);
// for mobile
router.post('/users/login', userController.mobileAppLogin);
router.post('/users/auth/refresh', userController.mobileRefreshToken);
router.post('/users/otp/rest/password', accountController_1.handleResendOtpVerification);
// user/verify/otp
router.post('/users/verify/otp', accountController_1.verifyOtp);
// new passwords
router.post('/users/mobile/create/password', accountController_1.resetPasswordWithNewPassword);
// create new user
router.post('/users/create/mobile', userController.mobileUserRegister);
router.post('/users/otp/resend/mobile', accountController_1.AccountCreationResendOtp);
// verify otp account creation 
router.post('/users/verify/account/otp', accountController_1.verifyOtpAccountCreation);
exports.default = router;
