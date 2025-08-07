import prisma from '../lib/prisma';
import { Request, Response } from 'express';
import { EntityType } from '@prisma/client';
import crypto from 'crypto';
import { z } from 'zod';

const qrCodeSchema = z.object({
  entityType: z.enum(['ORDER', 'DELIVERY', 'INVOICE']),
  entityId: z.string(),
});

export async function generateQrCode(req: Request, res: Response) {
  try {
    const { entityType, entityId } = qrCodeSchema.parse(req.body);

    // Create code + hash
    const code = `QR-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const hash = crypto.createHash('sha256').update(code + entityId).digest('hex');

    const qr = await prisma.qrCode.create({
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
  } catch (error: any) {
    res.status(400).json({
      message: 'Failed to generate QR code',
      error: error.message,
    });
  }
}


export async function getQrCode(req: Request, res: Response) {
  const { id } = req.params;

  try {
    const qr = await prisma.qrCode.findUnique({
      where: { id },
      include: { scans: true },
    });

    if (!qr) {
      return res.status(404).json({ message: 'QR Code not found' });
    }

    res.status(200).json(qr);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving QR Code' });
  }
}


const scanSchema = z.object({
  qrCodeId: z.string(),
  userId: z.string(),
  locationLat: z.number().optional(),
  locationLng: z.number().optional(),
  deviceInfo: z.string().optional(),
  code: z.string().optional(),
});

export async function scanQrCodeViaLink(req: Request, res: Response) {
  try {
    const { code } = req.params;
    const { hash } = req.query;

    const qrCode = await prisma.qrCode.findUnique({
      where: { code },
    });

    if (!qrCode) {
      return res.status(404).json({ message: 'QR code not found' });
    }

    const expectedHash = crypto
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
  } catch (error: any) {
    res.status(500).json({ message: 'Internal error', error: error.message });
  }
}


// private reveal

export async function scanQrCodeDirect(req: Request, res: Response) {
  try {
    const { code, userId, locationLat, locationLng, deviceInfo } = scanSchema.parse(req.body);

    const qrCode = await prisma.qrCode.findUnique({ where: { code } });
    if (!qrCode) return res.status(404).json({ message: 'QR code not found' });

    if (qrCode.expiresAt && new Date() > qrCode.expiresAt) {
      return res.status(410).json({ message: 'QR code expired' });
    }

    const scan = await prisma.qrCodeScan.create({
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
  } catch (error: any) {
    res.status(400).json({
      message: 'Failed to record scan',
      error: error.message,
    });
  }
}

export async function getQrScans(req: Request, res: Response) {
  const { qrCodeId } = req.params;

  try {
    const scans = await prisma.qrCodeScan.findMany({
      where: { qrCodeId },
      orderBy: { createdAt: 'desc' },
      include: { scannedBy: true },
    });

    res.status(200).json(scans);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch scans' });
  }
}
