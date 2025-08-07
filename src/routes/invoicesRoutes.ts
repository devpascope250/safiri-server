import { Router } from 'express';
import * as invoicesController  from '../controllers/createInvoiceForOrder';
const router = Router();

// GET all invoices
router.get('/invoices', invoicesController.listInvoices);

// GET invoice by id
router.get('/invoices/:id', invoicesController.getInvoiceById);

// POST new invoice
router.post('/invoices', invoicesController.createInvoice);

// PATCH update invoice
router.patch('/invoices/:id/pay', invoicesController.payInvoice);

export default router;