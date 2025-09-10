"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createDocument = createDocument;
exports.getDocumentsByEntity = getDocumentsByEntity;
exports.getDocumentById = getDocumentById;
exports.deleteDocument = deleteDocument;
const prisma_1 = __importDefault(require("../lib/prisma"));
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
// Zod schema to validate document creation input
const createDocumentSchema = zod_1.z.object({
    name: zod_1.z.string(),
    type: zod_1.z.enum(['IMAGE', 'PDF', 'SIGNATURE', 'INVOICE', 'RECEIPT', 'OTHER']),
    url: zod_1.z.string().url(),
    size: zod_1.z.number().int().positive(),
    userId: zod_1.z.string(),
    entityType: zod_1.z.nativeEnum(client_1.EntityType),
    entityId: zod_1.z.string(),
    // Optional relations
    orderId: zod_1.z.string().optional(),
    deliveryId: zod_1.z.string().optional(),
    invoiceId: zod_1.z.string().optional(),
});
// Create a new document entry
async function createDocument(req, res) {
    try {
        const data = createDocumentSchema.parse(req.body);
        const document = await prisma_1.default.document.create({
            data,
        });
        res.status(201).json({ message: 'Document uploaded successfully', document });
    }
    catch (error) {
        console.error('Error creating document:', error);
        res.status(400).json({ message: 'Failed to upload document', error: error.message });
    }
}
// Get documents by entity type and ID
async function getDocumentsByEntity(req, res) {
    const { entityType, entityId } = req.params;
    try {
        const documents = await prisma_1.default.document.findMany({
            where: {
                entityType: entityType,
                entityId,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
        res.status(200).json(documents);
    }
    catch (error) {
        console.error('Error fetching documents:', error);
        res.status(500).json({ message: 'Failed to fetch documents' });
    }
}
// Get a single document by ID
async function getDocumentById(req, res) {
    const { id } = req.params;
    try {
        const document = await prisma_1.default.document.findUnique({
            where: { id },
        });
        if (!document) {
            return res.status(404).json({ message: 'Document not found' });
        }
        res.status(200).json(document);
    }
    catch (error) {
        console.error('Error fetching document:', error);
        res.status(500).json({ message: 'Failed to fetch document' });
    }
}
// Optional: Delete document by ID
async function deleteDocument(req, res) {
    const { id } = req.params;
    try {
        await prisma_1.default.document.delete({
            where: { id },
        });
        res.status(200).json({ message: 'Document deleted successfully' });
    }
    catch (error) {
        console.error('Error deleting document:', error);
        res.status(500).json({ message: 'Failed to delete document' });
    }
}
