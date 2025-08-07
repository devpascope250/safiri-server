"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.smsController = exports.SmsController = void 0;
const sms_service_1 = __importDefault(require("../services/sms.service"));
class SmsController {
    constructor(smsService) {
        this.smsService = smsService;
    }
    async sendSms(req, res) {
        try {
            const { to, message, senderId, callbackUrl } = req.body;
            if (!to || !message) {
                return res.status(400).json({
                    success: false,
                    error: 'Both "to" and "message" are required',
                });
            }
            const result = await this.smsService.sendSms({
                to,
                message,
                senderId,
                callbackUrl,
            });
            res.json({
                success: true,
                data: result,
                messageId: this.smsService.generateMessageId()
            });
        }
        catch (error) {
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to send SMS',
            });
        }
    }
    async getBalance(req, res) {
        try {
            const balance = await this.smsService.getBalance();
            res.json({
                success: true,
                balance: balance.balance,
                currency: balance.currency
            });
        }
        catch (error) {
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to check balance',
            });
        }
    }
    async sendBulkSms(req, res) {
        try {
            const { messages } = req.body;
            if (!messages || !Array.isArray(messages)) {
                return res.status(400).json({
                    success: false,
                    error: 'Messages array is required',
                });
            }
            // You would need to implement bulk sending in the service
            const results = await Promise.all(messages.map(msg => this.smsService.sendSms({
                to: msg.to,
                message: msg.message,
                senderId: msg.senderId
            })));
            res.json({
                success: true,
                results,
                batchId: this.smsService.generateMessageId()
            });
        }
        catch (error) {
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to send bulk SMS',
            });
        }
    }
}
exports.SmsController = SmsController;
// Export a pre-configured instance
exports.smsController = new SmsController(sms_service_1.default);
