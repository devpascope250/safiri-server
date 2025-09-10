"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const sms_controller_1 = require("../controllers/sms.controller");
const authMiddleware_1 = require("../middlewares/authMiddleware");
const router = (0, express_1.Router)();
router.post('/send/sms', (0, authMiddleware_1.authMiddleware)(['ADMIN', 'PARTNER_ADMIN', 'PARTNER_STAFF']), sms_controller_1.smsController.sendSms.bind(sms_controller_1.smsController));
exports.default = router;
