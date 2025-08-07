// src/services/sms.service.ts
import axios, { AxiosInstance, AxiosResponse } from 'axios';
import * as crypto from 'crypto';

// Types for SMS Portal responses
interface SmsMessage {
  content: string;
  destination: string;
}

interface SmsResponse {
  messages: {
    apiMessageId: string;
    accepted: boolean;
    to: string;
    error?: string;
  }[];
}

interface BalanceResponse {
  balance: number;
  currency: string;
}

interface AuthTokenResponse {
  token: string;
  expires: string;
}

interface SendSmsOptions {
  to: string;
  message: string;
  senderId?: string;
  callbackUrl?: string;
}

export interface ISmsService {
  sendSms(options: SendSmsOptions): Promise<SmsResponse>;
  getBalance(): Promise<BalanceResponse>;
  generateMessageId(): string;
}

export class SmsPortalService implements ISmsService {
  private client: AxiosInstance;
  private baseUrl: string = 'https://rest.smsportal.com/v1';
  private authToken: string | null = null;
  private tokenExpiry: Date | null = null;
  
  
  constructor(
    private clientId: string,
    private clientSecret: string
  ) {
    this.client = axios.create({
      baseURL: this.baseUrl,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor to handle authentication
    this.client.interceptors.request.use(async (config) => {
      if (!this.authToken || !this.tokenExpiry || new Date() > this.tokenExpiry) {
        await this.authenticate();
      }
      config.headers.Authorization = `Bearer ${this.authToken}`;
      return config;
    });
  }

  

  private async authenticate(): Promise<void> {
    try {
      const authString = `${this.clientId}:${this.clientSecret}`;
      const authToken = Buffer.from(authString).toString('base64');
      
      const response: AxiosResponse<AuthTokenResponse> = await axios.post(
        `${this.baseUrl}/authentication`,
        {},
        {
          headers: {
            Authorization: `Basic ${authToken}`,
          },
        }
      );

      this.authToken = response.data.token;
      this.tokenExpiry = new Date(response.data.expires);
    } catch (error: any) {
      console.error('Authentication error:', error.response?.data || error.message);
      throw new Error('Failed to authenticate with SMS portal');
    }
  }

  async sendSms(options: SendSmsOptions): Promise<SmsResponse> {
    try {
      const { to, message, senderId, callbackUrl } = options;
      
      const payload: any = {
        messages: [
          {
            content: message,
            destination: to,
          },
        ],
      };

      if (senderId) {
        payload.messages[0].senderId = senderId;
      }

      if (callbackUrl) {
        payload.messages[0].callbackUrl = callbackUrl;
      }

      const response: AxiosResponse<SmsResponse> = await this.client.post(
        '/bulkmessages',
        payload
      );

      return response.data;
    } catch (error: any) {
      console.error('SMS sending error:', error.response?.data || error.message);
      throw new Error(
        error.response?.data?.message || 'Failed to send SMS message'
      );
    }
  }

  async getBalance(): Promise<BalanceResponse> {
    try {
      const response: AxiosResponse<BalanceResponse> = await this.client.get(
        '/wallet/balance'
      );
      return response.data;
    } catch (error: any) {
      console.error('Balance check error:', error.response?.data || error.message);
      throw new Error(
        error.response?.data?.message || 'Failed to check SMS balance'
      );
    }
  }

  // Additional utility method to generate message IDs
  generateMessageId(): string {
    return crypto.randomBytes(8).toString('hex');
  }
}

// Singleton instance of the SMS service
const smsService = new SmsPortalService(
  process.env.SMSPORTAL_CLIENT_ID || '306eda10-e95b-4265-93dc-2210b7716740',
  process.env.SMSPORTAL_CLIENT_SECRET || '01d494de-5805-439a-841a-61752f900ffd'
);

export default smsService;