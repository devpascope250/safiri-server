import { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { z } from 'zod';
import { EntityType } from '@prisma/client';

// Zod schema to validate document creation input
const createDocumentSchema = z.object({
  name: z.string(),
  type: z.enum(['IMAGE', 'PDF', 'SIGNATURE', 'INVOICE', 'RECEIPT', 'OTHER']),
  url: z.string().url(),
  size: z.number().int().positive(),
  userId: z.string(),
  entityType: z.nativeEnum(EntityType),
  entityId: z.string(),

  // Optional relations
  orderId: z.string().optional(),
  deliveryId: z.string().optional(),
  invoiceId: z.string().optional(),
});

// Create a new document entry
export async function createDocument(req: Request, res: Response) {
  try {
    const data = createDocumentSchema.parse(req.body);

    const document = await prisma.document.create({
      data,
    });

    res.status(201).json({ message: 'Document uploaded successfully', document });
  } catch (error: any) {
    console.error('Error creating document:', error);
    res.status(400).json({ message: 'Failed to upload document', error: error.message });
  }
}

// Get documents by entity type and ID
export async function getDocumentsByEntity(req: Request, res: Response) {
  const { entityType, entityId } = req.params;

  try {
    const documents = await prisma.document.findMany({
      where: {
        entityType: entityType as EntityType,
        entityId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.status(200).json(documents);
  } catch (error) {
    console.error('Error fetching documents:', error);
    res.status(500).json({ message: 'Failed to fetch documents' });
  }
}

// Get a single document by ID
export async function getDocumentById(req: Request, res: Response) {
  const { id } = req.params;

  try {
    const document = await prisma.document.findUnique({
      where: { id },
    });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    res.status(200).json(document);
  } catch (error) {
    console.error('Error fetching document:', error);
    res.status(500).json({ message: 'Failed to fetch document' });
  }
}

// Optional: Delete document by ID
export async function deleteDocument(req: Request, res: Response) {
  const { id } = req.params;

  try {
    await prisma.document.delete({
      where: { id },
    });

    res.status(200).json({ message: 'Document deleted successfully' });
  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({ message: 'Failed to delete document' });
  }
}

