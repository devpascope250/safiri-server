import { Request, Response } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { TrackingEventType } from '@prisma/client';

const trackingEventSchema = z.object({
  deliveryId: z.string(),
  eventType: z.nativeEnum(TrackingEventType),
  locationLat: z.number().optional(),
  locationLng: z.number().optional(),
  notes: z.string().optional(),
});

export async function createTrackingEvent(req: Request, res: Response) {
  try {
    const data = trackingEventSchema.parse(req.body);

    // Validate delivery exists
    const delivery = await prisma.delivery.findUnique({
      where: { id: data.deliveryId },
    });
    if (!delivery) {
      return res.status(404).json({ message: 'Delivery not found' });
    }

    const event = await prisma.trackingEvent.create({
      data: {
        deliveryId: data.deliveryId,
        eventType: data.eventType,
        locationLat: data.locationLat,
        locationLng: data.locationLng,
        notes: data.notes,
      },
    });

    return res.status(201).json({
      message: 'Tracking event logged',
      trackingEvent: event,
    });
  } catch (err: any) {
    console.error('Error creating tracking event:', err);
    return res.status(400).json({
      message: 'Failed to log tracking event',
      error: err?.errors || err?.message || 'Unknown error',
    });
  }
}

export async function getTrackingEventsByDelivery(req: Request, res: Response) {
  const { deliveryId } = req.params;

  try {
    const events = await prisma.trackingEvent.findMany({
      where: { deliveryId },
      orderBy: { createdAt: 'asc' },
    });

    return res.status(200).json(events);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to fetch tracking events' });
  }
}
