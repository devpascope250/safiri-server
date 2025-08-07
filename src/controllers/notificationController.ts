import { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { z } from 'zod';

// Schema validation for creating a notification
const notificationSchema = z.object({
  userId: z.string(),
  title: z.string(),
  message: z.string(),
  type: z.enum(['INFO', 'WARNING', 'ALERT', 'SUCCESS', 'ERROR']),
  relatedEntityType: z.enum([
    'USER', 'PARTNER', 'WAREHOUSE', 'ORDER', 'DELIVERY', 'INVOICE'
  ]),
  relatedEntityId: z.string(),
  orderId: z.string().optional(),
});


export async function createNotification(req: Request, res: Response) {
  try {
    const data = notificationSchema.parse(req.body);

    const notification = await prisma.notification.create({
      data,
    });

    res.status(201).json({
      message: 'Notification created successfully',
      notification,
    });
  } catch (error: any) {
    console.error(error);
    res.status(400).json({
      message: 'Failed to create notification',
      error: error.message,
    });
  }
}

export async function getNotificationsByUser(req: Request, res: Response) {
  const { userId } = req.params;

  try {
    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json(notifications);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to fetch notifications' });
  }
}



export async function markAsRead(req: Request, res: Response) {
  const { id } = req.params;

  try {
    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });

    res.status(200).json({ message: 'Notification marked as read', updated });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to mark as read' });
  }
}



export async function deleteNotification(req: Request, res: Response) {
  const { id } = req.params;

  try {
    await prisma.notification.delete({ where: { id } });
    res.status(200).json({ message: 'Notification deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to delete notification' });
  }
}


export async function sendNotification({
  userId,
  title,
  message,
  type,
  relatedEntityType,
  relatedEntityId,
  orderId,
}: {
  userId: string;
  title: string;
  message: string;
  type: 'INFO' | 'WARNING' | 'ALERT' | 'SUCCESS' | 'ERROR';
  relatedEntityType: 'USER' | 'PARTNER' | 'WAREHOUSE' | 'ORDER' | 'DELIVERY' | 'INVOICE';
  relatedEntityId: string;
  orderId?: string;
}) {
  return await prisma.notification.create({
    data: {
      userId,
      title,
      message,
      type,
      relatedEntityType,
      relatedEntityId,
      orderId,
    },
  });
}
