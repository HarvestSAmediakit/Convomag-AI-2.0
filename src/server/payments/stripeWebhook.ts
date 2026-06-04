import Stripe from 'stripe';
import { Request, Response } from 'express';

let stripeClient: Stripe | null = null;
function getStripe() {
  if (!stripeClient && process.env.STRIPE_SECRET_KEY) {
    stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return stripeClient;
}

export default async function stripeWebhook(req: Request, res: Response) {
  const sig = req.headers['stripe-signature'];
  const stripe = getStripe();
  
  if (!stripe) {
    return res.status(500).json({ error: 'Stripe is not configured' });
  }

  try {
    // Note: requires raw body parser
    const event = stripe.webhooks.constructEvent(req.body, sig as string, process.env.STRIPE_WEBHOOK_SECRET || '');
    if (event.type === 'customer.subscription.created') {
      console.log('Subscription created', event.data.object);
      // handle subscription
    }
    res.json({ received: true });
  } catch (err: any) {
    console.error(err);
    res.status(400).send({ error: `Webhook Error: ${err.message}` });
  }
}
