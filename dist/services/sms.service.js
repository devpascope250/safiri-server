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
exports.SmsPortalService = void 0;
// src/services/sms.service.ts
const axios_1 = __importDefault(require("axios"));
const crypto = __importStar(require("crypto"));
class SmsPortalService {
    constructor(clientId, clientSecret) {
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.baseUrl = 'https://rest.smsportal.com/v1';
        this.authToken = null;
        this.tokenExpiry = null;
        this.client = axios_1.default.create({
            baseURL: this.baseUrl,
            headers: {
                'Content-Type': 'application/json',
            },
        });
        // Add request interceptor to handle authentication
        this.client.interceptors.request.use(async (config) => {
            if (!this.authToken || !this.tokenExpiry || new Date() > this.tokenExpiry) {
                await this.authenticate();
            }
            config.headers.Authorization = `Bearer ${this.authToken}`;
            return config;
        });
    }
    async authenticate() {
        var _a;
        try {
            const authString = `${this.clientId}:${this.clientSecret}`;
            const authToken = Buffer.from(authString).toString('base64');
            const response = await axios_1.default.post(`${this.baseUrl}/authentication`, {}, {
                headers: {
                    Authorization: `Basic ${authToken}`,
                },
            });
            this.authToken = response.data.token;
            this.tokenExpiry = new Date(response.data.expires);
        }
        catch (error) {
            console.error('Authentication error:', ((_a = error.response) === null || _a === void 0 ? void 0 : _a.data) || error.message);
            throw new Error('Failed to authenticate with SMS portal');
        }
    }
    async sendSms(options) {
        var _a, _b, _c;
        try {
            const { to, message, senderId, callbackUrl } = options;
            const payload = {
                messages: [
                    {
                        content: message,
                        destination: to,
                    },
                ],
            };
            if (senderId) {
                payload.messages[0].senderId = senderId;
            }
            if (callbackUrl) {
                payload.messages[0].callbackUrl = callbackUrl;
            }
            const response = await this.client.post('/bulkmessages', payload);
            return response.data;
        }
        catch (error) {
            console.error('SMS sending error:', ((_a = error.response) === null || _a === void 0 ? void 0 : _a.data) || error.message);
            throw new Error(((_c = (_b = error.response) === null || _b === void 0 ? void 0 : _b.data) === null || _c === void 0 ? void 0 : _c.message) || 'Failed to send SMS message');
        }
    }
    async getBalance() {
        var _a, _b, _c;
        try {
            const response = await this.client.get('/wallet/balance');
            return response.data;
        }
        catch (error) {
            console.error('Balance check error:', ((_a = error.response) === null || _a === void 0 ? void 0 : _a.data) || error.message);
            throw new Error(((_c = (_b = error.response) === null || _b === void 0 ? void 0 : _b.data) === null || _c === void 0 ? void 0 : _c.message) || 'Failed to check SMS balance');
        }
    }
    // Additional utility method to generate message IDs
    generateMessageId() {
        return crypto.randomBytes(8).toString('hex');
    }
}
exports.SmsPortalService = SmsPortalService;
// Singleton instance of the SMS service
const smsService = new SmsPortalService(process.env.SMSPORTAL_CLIENT_ID || '306eda10-e95b-4265-93dc-2210b7716740', process.env.SMSPORTAL_CLIENT_SECRET || '01d494de-5805-439a-841a-61752f900ffd');
exports.default = smsService;
