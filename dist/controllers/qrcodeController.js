"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateQrCode = generateQrCode;
exports.getQrCode = getQrCode;
exports.scanQrCodeViaLink = scanQrCodeViaLink;
exports.scanQrCodeDirect = scanQrCodeDirect;
exports.getQrScans = getQrScans;
const prisma_1 = __importDefault(require("../lib/prisma"));
const crypto_1 = __importDefault(require("crypto"));
const zod_1 = __importDefault(require("zod"));
const qrCodeSchema = zod_1.default.object({
    entityType: zod_1.default.enum(['ORDER', 'DELIVERY', 'INVOICE']),
    entityId: zod_1.default.string(),
});
async function generateQrCode(req, res) {
    try {
        const { entityType, entityId } = qrCodeSchema.parse(req.body);
        // Create code + hash
        const code = `QR-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const hash = crypto_1.default.createHash('sha256').update(code + entityId).digest('hex');
        const qr = await prisma_1.default.qrCode.create({
            data: {
                code,
                hash,
                entityType,
                entityId,
            },
        });
        res.status(201).json({
            message: 'QR Code created',
            qr,
        });
    }
    catch (error) {
        res.status(400).json({
            message: 'Failed to generate QR code',
            error: error.message,
        });
    }
}
async function getQrCode(req, res) {
    const { id } = req.params;
    try {
        const qr = await prisma_1.default.qrCode.findUnique({
            where: { id },
            include: { scans: true },
        });
        if (!qr) {
            return res.status(404).json({ message: 'QR Code not found' });
        }
        res.status(200).json(qr);
    }
    catch (error) {
        res.status(500).json({ message: 'Error retrieving QR Code' });
    }
}
const scanSchema = zod_1.default.object({
    qrCodeId: zod_1.default.string(),
    userId: zod_1.default.string(),
    locationLat: zod_1.default.number().optional(),
    locationLng: zod_1.default.number().optional(),
    deviceInfo: zod_1.default.string().optional(),
    code: zod_1.default.string().optional(),
});
async function scanQrCodeViaLink(req, res) {
    try {
        const { code } = req.params;
        const { hash } = req.query;
        const qrCode = await prisma_1.default.qrCode.findUnique({
            where: { code },
        });
        if (!qrCode) {
            return res.status(404).json({ message: 'QR code not found' });
        }
        const expectedHash = crypto_1.default
            .createHash('sha256')
            .update(qrCode.code + qrCode.entityId)
            .digest('hex');
        if (expectedHash !== hash) {
            return res.status(403).json({ message: 'Invalid QR hash' });
        }
        if (qrCode.expiresAt && new Date() > qrCode.expiresAt) {
            return res.status(410).json({ message: 'QR code expired' });
        }
        // You can fetch the associated entity if needed here...
        res.status(200).json({
            message: 'QR code is valid',
            entityType: qrCode.entityType,
            entityId: qrCode.entityId,
        });
    }
    catch (error) {
        res.status(500).json({ message: 'Internal error', error: error.message });
    }
}
// private reveal
async function scanQrCodeDirect(req, res) {
    try {
        const { code, userId, locationLat, locationLng, deviceInfo } = scanSchema.parse(req.body);
        const qrCode = await prisma_1.default.qrCode.findUnique({ where: { code } });
        if (!qrCode)
            return res.status(404).json({ message: 'QR code not found' });
        if (qrCode.expiresAt && new Date() > qrCode.expiresAt) {
            return res.status(410).json({ message: 'QR code expired' });
        }
        const scan = await prisma_1.default.qrCodeScan.create({
            data: {
                qrCodeId: qrCode.id,
                userId,
                locationLat,
                locationLng,
                deviceInfo,
            },
        });
        res.status(201).json({
            message: 'QR code scan recorded',
            scan,
        });
    }
    catch (error) {
        res.status(400).json({
            message: 'Failed to record scan',
            error: error.message,
        });
    }
}
async function getQrScans(req, res) {
    const { qrCodeId } = req.params;
    try {
        const scans = await prisma_1.default.qrCodeScan.findMany({
            where: { qrCodeId },
            orderBy: { createdAt: 'desc' },
            include: { scannedBy: true },
        });
        res.status(200).json(scans);
    }
    catch (error) {
        res.status(500).json({ message: 'Failed to fetch scans' });
    }
}
