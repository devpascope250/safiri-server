"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUserPaymentProvider = exports.getAdminTransactionsLogs = exports.getPartnerTransactions = exports.getUserTransactions = exports.getUserPaymentMethods = exports.userAddPaymentMethod = exports.getAllProviders = exports.updateProvider = exports.createProvider = void 0;
// import express validator
const express_validator_1 = require("express-validator");
const axios_1 = __importDefault(require("axios"));
const paymentProviderValidation = [
    (0, express_validator_1.body)("name").isString().withMessage("Name must be a string"),
    (0, express_validator_1.body)("logo").isString().withMessage("Logo must be a string"),
    (0, express_validator_1.body)("serviceCharge").isNumeric().withMessage("Service charge must be a number"),
    (0, express_validator_1.body)("providerCharge").isNumeric().withMessage("Provider charge must be a number"),
    (0, express_validator_1.body)("paymentApi").isString().withMessage("Payment API must be a string"),
    (0, express_validator_1.body)("isActive").isBoolean().withMessage("IsActive must be a boolean"),
    (0, express_validator_1.body)("systemStatus").isIn(["ACTIVE", "MAINTENANCE", "DISABLED"]).withMessage("Invalid system status"),
];
const createProvider = async (req, res) => {
    var _a, _b;
    const token = (_a = req.user) === null || _a === void 0 ? void 0 : _a.authToken;
    const platform = (_b = req.user) === null || _b === void 0 ? void 0 : _b.platform;
    await Promise.all(paymentProviderValidation.map(validation => validation.run(req)));
    const errors = (0, express_validator_1.validationResult)(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    try {
        const save = await axios_1.default.post(`${process.env.PAYMENT_BACKEND_URL}/provider/register`, req.body, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform
            }
        });
        return res.status(201).json(save.data);
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ error: error });
    }
};
exports.createProvider = createProvider;
// update provider
const updateProvider = async (req, res) => {
    var _a, _b;
    await Promise.all(paymentProviderValidation.map(validation => validation.run(req)));
    const errors = (0, express_validator_1.validationResult)(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    const token = (_a = req.user) === null || _a === void 0 ? void 0 : _a.authToken;
    const platform = (_b = req.user) === null || _b === void 0 ? void 0 : _b.platform;
    try {
        const update = await axios_1.default.put(`${process.env.PAYMENT_BACKEND_URL}/provider/update/${req.params.id}`, req.body, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform
            }
        });
        return res.status(200).json(update.data);
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ error: error });
    }
};
exports.updateProvider = updateProvider;
// get all providers
const getAllProviders = async (req, res) => {
    var _a, _b;
    const token = (_a = req.user) === null || _a === void 0 ? void 0 : _a.authToken;
    const platform = (_b = req.user) === null || _b === void 0 ? void 0 : _b.platform;
    try {
        const response = await axios_1.default.get(`${process.env.PAYMENT_BACKEND_URL}/provider/all`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform
            }
        });
        return res.status(200).json(response.data);
    }
    catch (error) {
        return res.status(500).json({ error: error });
    }
};
exports.getAllProviders = getAllProviders;
const userAddPaymentMethod = async (req, res) => {
    var _a, _b, _c, _d, _e;
    const token = (_a = req.user) === null || _a === void 0 ? void 0 : _a.authToken;
    const platform = (_b = req.user) === null || _b === void 0 ? void 0 : _b.platform;
    try {
        const response = await axios_1.default.post(`${process.env.PAYMENT_BACKEND_URL}/add-user/payment-method`, req.body, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform,
                'x-parent-id': (_d = (_c = req.user) === null || _c === void 0 ? void 0 : _c.partner) === null || _d === void 0 ? void 0 : _d.id,
                'x-user-type': (_e = req.user) === null || _e === void 0 ? void 0 : _e.userType
            }
        });
        return res.status(201).json(response.data);
    }
    catch (error) {
        console.log(error);
        if (axios_1.default.isAxiosError(error) && error.response) {
            return res.status(500).json({ message: error.response.data.message });
        }
        return res.status(500).json({ message: 'An unknown error occurred' });
    }
};
exports.userAddPaymentMethod = userAddPaymentMethod;
const getUserPaymentMethods = async (req, res) => {
    var _a, _b, _c;
    const token = (_a = req.user) === null || _a === void 0 ? void 0 : _a.authToken;
    const platform = (_b = req.user) === null || _b === void 0 ? void 0 : _b.platform;
    try {
        const response = await axios_1.default.get(`${process.env.PAYMENT_BACKEND_URL}/user/payment-methods`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform,
                'x-user-type': (_c = req.user) === null || _c === void 0 ? void 0 : _c.userType
            }
        });
        return res.status(200).json(response.data);
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ error: error });
    }
};
exports.getUserPaymentMethods = getUserPaymentMethods;
// get all transaction
const getUserTransactions = async (req, res) => {
    var _a, _b;
    const token = (_a = req.user) === null || _a === void 0 ? void 0 : _a.authToken;
    const platform = (_b = req.user) === null || _b === void 0 ? void 0 : _b.platform;
    try {
        const response = await axios_1.default.get(`${process.env.PAYMENT_BACKEND_URL}/user/transactions`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform
            }
        });
        return res.status(200).json(response.data);
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ error: error });
    }
};
exports.getUserTransactions = getUserTransactions;
// get partner transactions
const getPartnerTransactions = async (req, res) => {
    var _a, _b;
    try {
        const token = (_a = req.user) === null || _a === void 0 ? void 0 : _a.authToken;
        const platform = (_b = req.user) === null || _b === void 0 ? void 0 : _b.platform;
        const response = await axios_1.default.get(`${process.env.PAYMENT_BACKEND_URL}/partner/transactions`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform
            }
        });
        return res.status(200).json(response.data);
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ error: error });
    }
};
exports.getPartnerTransactions = getPartnerTransactions;
// get admin transaction logs
const getAdminTransactionsLogs = async (req, res) => {
    var _a, _b;
    const token = (_a = req.user) === null || _a === void 0 ? void 0 : _a.authToken;
    const platform = (_b = req.user) === null || _b === void 0 ? void 0 : _b.platform;
    try {
        const response = await axios_1.default.get(`${process.env.PAYMENT_BACKEND_URL}/admin/transactions/logs`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform
            }
        });
        return res.status(200).json(response.data);
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ error: error });
    }
};
exports.getAdminTransactionsLogs = getAdminTransactionsLogs;
const getUserPaymentProvider = async (req, res) => {
    var _a, _b, _c;
    const token = (_a = req.user) === null || _a === void 0 ? void 0 : _a.authToken;
    const platform = (_b = req.user) === null || _b === void 0 ? void 0 : _b.platform;
    try {
        const response = await axios_1.default.get(`${process.env.PAYMENT_BACKEND_URL}/user/payment-providers`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform,
                'x-user-type': (_c = req.user) === null || _c === void 0 ? void 0 : _c.userType
            }
        });
        return res.status(200).json(response.data);
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ error: error });
    }
};
exports.getUserPaymentProvider = getUserPaymentProvider;
