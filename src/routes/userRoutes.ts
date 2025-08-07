import express from 'express';
import * as userController from '../controllers/userController';
import * as partnerControler from '../controllers/partnerController'
import { uploadUserAndPartnerImages } from '../middlewares/upload';
import { handleResetPassword, resetWithNewPassword, verifyPasswordResetToken, verifyUserToken, handleResendOtpVerification, verifyOtp, resetPasswordWithNewPassword, AccountCreationResendOtp, verifyOtpAccountCreation} from '../controllers/accountController';
import { authMiddleware } from '../middlewares/authMiddleware';
const router = express.Router();

router.get('/check/auth', authMiddleware(['ADMIN', 'CLIENT', 'ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), userController.isAuthenticated);
router.post('/register', userController.userRegister);
router.post('/login', userController.userLogin);
router.get('/verify-account', verifyUserToken);
router.post('/reset-password', handleResetPassword);
router.get('/reset-password', verifyPasswordResetToken);
router.post('/reset-with-new-password/:token', resetWithNewPassword);
router.post('/update-profile', authMiddleware(['ADMIN', 'CLIENT', 'ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), userController.updateUserProfile);
router.post('/change-profile', authMiddleware(['ADMIN', 'CLIENT', 'ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), uploadUserAndPartnerImages, userController.changeProfilePicture);
// change password
router.post('/change-password', authMiddleware(['ADMIN', 'CLIENT', 'ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), userController.updateUserPassword);
router.get('/get-profile', authMiddleware(['ADMIN', 'CLIENT', 'ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), userController.getProfile);
router.post('/logout', authMiddleware(['ADMIN', 'CLIENT', 'ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), userController.userLogout);

// partner routes
router.post('/partner/register', authMiddleware(['ADMIN']), uploadUserAndPartnerImages, partnerControler.RegisterNewPartner);
router.get('/partners/all', authMiddleware(['ADMIN']), partnerControler.getAllPartners);
router.put('/partner/update/:id', authMiddleware(['ADMIN']), uploadUserAndPartnerImages, partnerControler.updatePartner);
router.get('/partners/:userType/type', authMiddleware(['ADMIN']), partnerControler.getPartnerByUserType);
// partner staff routes
router.get('/partners/partners-staff/all', authMiddleware(['PARTNER_ADMIN']), partnerControler.getAllPartnerStaff);
router.post('/partner/staff/register', authMiddleware(['PARTNER_ADMIN']), uploadUserAndPartnerImages, partnerControler.RegisterNewPartnerStaff);
router.put('/partner/staff/update/:id', authMiddleware(['PARTNER_ADMIN']), uploadUserAndPartnerImages, partnerControler.updatePartnerStaff);
// delete partner staff
router.delete('/partner/staff/delete/:id', authMiddleware(['PARTNER_ADMIN']), partnerControler.deleteStaffPartner);


// for mobile
router.post('/users/login', userController.mobileAppLogin);
router.post('/users/auth/refresh', userController.mobileRefreshToken);
router.post('/users/otp/rest/password', handleResendOtpVerification);
// user/verify/otp
router.post('/users/verify/otp', verifyOtp);
// new passwords
router.post('/users/mobile/create/password', resetPasswordWithNewPassword);

// create new user
router.post('/users/create/mobile', userController.mobileUserRegister);
router.post('/users/otp/resend/mobile', AccountCreationResendOtp);
// verify otp account creation 
router.post('/users/verify/account/otp', verifyOtpAccountCreation);
export default router; 