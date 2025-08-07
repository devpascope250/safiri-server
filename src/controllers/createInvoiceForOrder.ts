import prisma from '../lib/prisma';
import { InvoiceStatus, PaymentMethod, PaymentStatus } from '@prisma/client';
import type { Request, Response } from 'express';
export async function createInvoiceForOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { partner: true },
  });

  if (!order) throw new Error('Order not found');
  if (!order.partnerId) throw new Error('Order missing partner');

  const totalAmount = order.totalAmount;
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 7); // invoice due in 7 days

  const invoice = await prisma.invoice.create({
    data: {
      orderId: order.id,
      partnerId: order.partnerId,
      amount: totalAmount || 0,
      dueDate,
      status: InvoiceStatus.PENDING,
    },
  });

  return invoice;
}




// POST /api/invoices
export async function createInvoice(req: Request, res: Response) {
  try {
    const { orderId } = req.body as { orderId: string };
    const invoice = await createInvoiceForOrder(orderId);

    res.status(201).json({
      message: 'Invoice created successfully',
      invoice,
    });
  } catch (err: any) {
    console.error(err);
    res.status(400).json({
      message: 'Failed to create invoice',
      error: err.message,
    });
  }
}


// GET /api/invoices/:id
export async function getInvoiceById(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const invoice = await prisma.invoice.findUnique({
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
  } catch (err) {
    res.status(500).json({ message: 'Error fetching invoice' });
  }
}


// PATCH /api/invoices/:id/pay
export async function payInvoice(req: Request, res: Response) {
  try {
    const { id } = req.params; // invoice ID
    const { amount, method, payerId, transactionId, notes } = req.body;

    // 1. Validate the invoice
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: { order: true },
    });

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    // 2. Create Payment
    const payment = await prisma.payment.create({
      data: {
        amount,
        method: method as PaymentMethod,
        status: PaymentStatus.PAID,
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
    const updatedInvoice = await prisma.invoice.update({
      where: { id },
      data: {
        paidAmount: {
          increment: amount,
        },
        status: PaymentStatus.PAID,
        paidAt: new Date(),
      },
    });

    res.status(200).json({
      message: 'Invoice paid successfully',
      invoice: updatedInvoice,
      payment,
    });

  } catch (err: any) {
    console.error(err);
    res.status(500).json({
      message: 'Payment failed',
      error: err.message,
    });
  }
}


// GET /api/invoices
export async function listInvoices(req: Request, res: Response) {
  try {
    const invoices = await prisma.invoice.findMany({
        where: {
           partnerId: req.user?.partner?.id
        },
      include: {
        order: true,
        payments: true,
        partner: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json(invoices);
  } catch (err) {
    res.status(500).json({ message: 'Error listing invoices' });
  }
}
