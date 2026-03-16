import Stripe from 'stripe';

type Req = { method?: string; body?: unknown };
type Res = {
  status: (code: number) => Res;
  setHeader: (name: string, value: string) => void;
  json: (body: unknown) => void;
};

type CheckoutBody = {
  userId?: string;
  email?: string;
};

function parseBody(body: unknown): CheckoutBody {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as CheckoutBody;
    } catch {
      return {};
    }
  }

  return (body as CheckoutBody) ?? {};
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    return res.status(500).json({ error: 'STRIPE_SECRET_KEY is not configured' });
  }

  const appUrl = process.env.APP_URL ?? 'http://localhost:3000';
  const { userId, email } = parseBody(req.body);

  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'StudyFlow AI Pro Plan',
              description: 'Unlimited PDF uploads and advanced AI features',
            },
            unit_amount: 700,
            recurring: { interval: 'month' },
          },
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${appUrl}?success=true`,
      cancel_url: `${appUrl}?canceled=true`,
      client_reference_id: userId,
      customer_email: email,
    });

    return res.status(200).json({ url: session.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Stripe request failed';
    return res.status(500).json({ error: message });
  }
}
