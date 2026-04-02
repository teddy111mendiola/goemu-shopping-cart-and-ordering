import axios, { AxiosInstance, AxiosError } from 'axios';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';

/**
 * Splynx Ticket Service
 *
 * Creates helpdesk tickets in Splynx for staff follow-up actions.
 * All methods are non-critical — callers must wrap in try/catch and continue on failure.
 */

// ============================================================================
// Types
// ============================================================================

type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';
type TicketMessageSource = 'administration' | 'api' | 'portal' | 'public_form' | 'incoming';

interface CreateTicketPayload {
  customer_id: number;
  subject: string;
  message: { message: string; source: TicketMessageSource };
  type_id: number;
  priority: TicketPriority;
}

// ============================================================================
// Service
// ============================================================================

class SplynxTicketService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: env.splynxApiUrl,
      timeout: 10000,
      headers: { 'Content-Type': 'application/json' },
      auth: {
        username: env.splynxApiKey,
        password: env.splynxApiSecret,
      },
    });
  }

  /**
   * Creates a verification helpdesk ticket in Splynx so staff can call the customer.
   * Non-critical — never fails signup.
   *
   * @param splynxCustomerId - Splynx customer ID
   * @param name - Customer full name (for message context)
   * @param phone - Customer phone (for message context)
   */
  async createVerificationTicket(
    splynxCustomerId: number,
    name: string,
    phone?: string,
  ): Promise<void> {
    const payload: CreateTicketPayload = {
      customer_id: splynxCustomerId,
      subject: 'Account Verification — Please call customer',
      message: {
        message:
          `New customer ${name} has signed up and is awaiting account verification. ` +
          (phone ? `Phone: ${phone}. ` : '') +
          'Please call the customer to verify their identity before activating their account.',
        source: 'api',
      },
      type_id: 1,   // 1 = Question (confirmed in Splynx Config → Support → Ticket Types)
      priority: 'medium',
    };

    // /admin/support/tickets is the confirmed endpoint for this Splynx instance
    // (emutel.splynx.app returns 404 on /admin/helpdesk/tickets)
    try {
      await this.client.post('/admin/support/tickets', payload);
      logger.info(
        `[Splynx Ticket] Verification ticket created for customer ${splynxCustomerId}`,
      );
    } catch (error: unknown) {
      if (error instanceof AxiosError) {
        logger.error(
          { err: error, status: error.response?.status, data: error.response?.data },
          `[Splynx Ticket] Failed to create ticket for customer ${splynxCustomerId}`,
        );
      } else {
        logger.error(
          { err: error },
          `[Splynx Ticket] Unexpected error for customer ${splynxCustomerId}`,
        );
      }
      throw error;
    }
  }
}

export const splynxTicketService = new SplynxTicketService();
