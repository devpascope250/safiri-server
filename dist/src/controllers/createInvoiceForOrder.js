"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createInvoiceForOrder = createInvoiceForOrder;
exports.createInvoice = createInvoice;
exports.getInvoiceById = getInvoiceById;
exports.payInvoice = payInvoice;
exports.listInvoices = listInvoices;
const prisma_1 = __importDefault(require("../lib/prisma"));
const client_1 = require("@prisma/client");
async function createInvoiceForOrder(orderId) {
    const order = await prisma_1.default.order.findUnique({
        where: { id: orderId },
        include: { partner: true },
    });
    if (!order)
        throw new Error('Order not found');
    if (!order.partnerId)
        throw new Error('Order missing partner');
    const totalAmount = order.totalAmount;
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 7); // invoice due in 7 days
    const invoice = await prisma_1.default.invoice.create({
        data: {
            orderId: order.id,
            partnerId: order.partnerId,
            amount: totalAmount || 0,
            dueDate,
            status: client_1.InvoiceStatus.PENDING,
        },
    });
    return invoice;
}
// POST /api/invoices
async function createInvoice(req, res) {
    try {
        const { orderId } = req.body;
        const invoice = await createInvoiceForOrder(orderId);
        res.status(201).json({
            message: 'Invoice created successfully',
            invoice,
        });
    }
    catch (err) {
        console.error(err);
        res.status(400).json({
            message: 'Failed to create invoice',
            error: err.message,
        });
    }
}
// GET /api/invoices/:id
async function getInvoiceById(req, res) {
    try {
        const { id } = req.params;
        const invoice = await prisma_1.default.invoice.findUnique({
            where: { id },
            include: {
                order: true,
                partner: true,
                payments: true,
                documents: true,
            },
        });
        if (!invoice) {
            return res.status(404).json({ message: 'Invoice not found' });
        }
        res.status(200).json(invoice);
    }
    catch (err) {
        res.status(500).json({ message: 'Error fetching invoice' });
    }
}
// PATCH /api/invoices/:id/pay
async function payInvoice(req, res) {
    try {
        const { id } = req.params; // invoice ID
        const { amount, method, payerId, transactionId, notes } = req.body;
        // 1. Validate the invoice
        const invoice = await prisma_1.default.invoice.findUnique({
            where: { id },
            include: { order: true },
        });
        if (!invoice) {
            return res.status(404).json({ message: 'Invoice not found' });
        }
        // 2. Create Payment
        const payment = await prisma_1.default.payment.create({
            data: {
                amount,
                method: method,
                status: client_1.PaymentStatus.PAID,
                transactionId,
                notes,
                orderId: invoice.orderId,
                invoiceId: id,
                payerId,
                isPayout: false, // This is a payment from client
                processedAt: new Date(),
            },
        });
        // 3. Update Invoice
        const updatedInvoice = await prisma_1.default.invoice.update({
            where: { id },
            data: {
                paidAmount: {
                    increment: amount,
                },
                status: client_1.PaymentStatus.PAID,
                paidAt: new Date(),
            },
        });
        res.status(200).json({
            message: 'Invoice paid successfully',
            invoice: updatedInvoice,
            payment,
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({
            message: 'Payment failed',
            error: err.message,
        });
    }
}
// GET /api/invoices
async function listInvoices(req, res) {
    var _a, _b;
    try {
        const invoices = await prisma_1.default.invoice.findMany({
            where: {
                partnerId: (_b = (_a = req.user) === null || _a === void 0 ? void 0 : _a.partner) === null || _b === void 0 ? void 0 : _b.id
            },
            include: {
                order: true,
                payments: true,
                partner: true,
            },
            orderBy: { createdAt: 'desc' },
        });
        res.status(200).json(invoices);
    }
    catch (err) {
        res.status(500).json({ message: 'Error listing invoices' });
    }
}
