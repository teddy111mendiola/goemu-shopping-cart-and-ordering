# Webhooks

This directory contains webhook handlers for external service integrations.

## Purpose

Webhooks allow external services to send real-time notifications to your application. Common use cases include:

- Payment processing (Stripe, PayPal)
- Email delivery notifications (SendGrid, Mailgun)
- Order fulfillment updates (ShipStation, Shopify)
- Authentication events (Auth0, Firebase)

## Structure

Create separate files for each webhook provider:

```
webhooks/
├── stripe.webhook.ts      # Stripe payment webhooks
├── sendgrid.webhook.ts    # Email event webhooks
├── shipstation.webhook.ts # Shipping webhooks
└── README.md
```

## Example Webhook Handler

```typescript
// webhooks/stripe.webhook.ts
import { Router, Request, Response } from 'express';
import { writeLog } from '@shared/shared-utils';

const router = Router();

/**
 * POST /api/webhooks/stripe
 * Handle Stripe webhook events
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const event = req.body;

    writeLog(`Stripe webhook received: ${event.type}`);

    switch (event.type) {
      case 'payment_intent.succeeded':
        // Handle successful payment
        break;
      case 'payment_intent.failed':
        // Handle failed payment
        break;
      default:
        writeLog(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    writeLog(`Stripe webhook error: ${error}`);
    res.status(400).send(`Webhook Error: ${error}`);
  }
});

export default router;
```

## Security Best Practices

1. **Verify webhook signatures** - Always validate that requests come from the claimed source
2. **Use HTTPS** - Webhooks should only be accepted over secure connections
3. **Implement idempotency** - Handle duplicate webhook deliveries gracefully
4. **Rate limiting** - Protect against webhook flooding
5. **Log everything** - Keep audit trail of all webhook events

## Adding New Webhooks

1. Create a new file: `webhooks/<service>.webhook.ts`
2. Implement the webhook handler with signature verification
3. Register the route in `routes/index.ts`:
   ```typescript
   import stripeWebhook from '../webhooks/stripe.webhook.js';
   router.use('/webhooks/stripe', stripeWebhook);
   ```
4. Update this README with the new webhook documentation
