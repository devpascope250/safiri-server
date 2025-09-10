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
const router = express_1.default.Router();
const authMiddleware_1 = require("../middlewares/authMiddleware");
const paymentsController = __importStar(require("../controllers/paymentsController"));
router.post('/admin-payments/providers/create', (0, authMiddleware_1.authMiddleware)(['ADMIN']), paymentsController.createProvider);
router.get('/admin-payments/providers', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), paymentsController.getAllProviders);
router.put('/admin-payments/providers/update/:id', (0, authMiddleware_1.authMiddleware)(['ADMIN']), paymentsController.updateProvider);
router.post('/user-payment-methods/add-payment-method', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN']), paymentsController.userAddPaymentMethod);
router.get('/user-payment-methods/get-all', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN', 'PARTNER_STAFF']), paymentsController.getUserPaymentMethods);
// get user transaction
router.get('/user-payment-methods/transactions', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN', 'PARTNER_STAFF']), paymentsController.getUserTransactions);
// get user payment provider
router.get('/user-payment-methods/payment-provider', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN', 'PARTNER_STAFF']), paymentsController.getUserPaymentProvider);
// get partner transactions
router.get('/user-payment-methods/partner-transactions', (0, authMiddleware_1.authMiddleware)(['PARTNER_ADMIN']), paymentsController.getPartnerTransactions);
// get transaction logs for admin
router.get('/admin-payment-methods/transactions/logs', (0, authMiddleware_1.authMiddleware)(['ADMIN']), paymentsController.getAdminTransactionsLogs);
exports.default = router;
