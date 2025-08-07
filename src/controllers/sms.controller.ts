// src/controllers/sms.controller.ts
import { Request, Response } from 'express';
import smsService, { ISmsService } from '../services/sms.service';

export class SmsController {
  constructor(private smsService: ISmsService) {}

  async sendSms(req: Request, res: Response) {
    try {
      const { to, message, senderId, callbackUrl } = req.body;
      
      if (!to || !message) {
        return res.status(400).json({
          success: false,
          error: 'Both "to" and "message" are required',
        });
      }

      const result = await this.smsService.sendSms({
        to,
        message,
        senderId,
        callbackUrl,
      });
      
      res.json({ 
        success: true, 
        data: result,
        messageId: this.smsService.generateMessageId() 
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to send SMS',
      });
    }
  }

  async getBalance(req: Request, res: Response) {
    try {
      const balance = await this.smsService.getBalance();
      res.json({ 
        success: true, 
        balance: balance.balance,
        currency: balance.currency
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to check balance',
      });
    }
  }

  async sendBulkSms(req: Request, res: Response) {
    try {
      const { messages } = req.body;
      
      if (!messages || !Array.isArray(messages)){
        return res.status(400).json({
          success: false,
          error: 'Messages array is required',
        });
      }

      // You would need to implement bulk sending in the service
      const results = await Promise.all(
        messages.map(msg => 
          this.smsService.sendSms({
            to: msg.to,
            message: msg.message,
            senderId: msg.senderId
          })
        )
      );

      res.json({ 
        success: true, 
        results,
        batchId: this.smsService.generateMessageId()
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to send bulk SMS',
      });
    }
  }
}

// Export a pre-configured instance
export const smsController = new SmsController(smsService);