import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';
import Stripe from 'npm:stripe@17.3.1';

// Preços recorrentes mensais criados no Stripe (produto ImobGest - Assinatura Mensal)
const PRECOS = {
  basico: 'price_1Ttcb8ImE7Iwn2Yo8gzvQ5BH',
  profissional: 'price_1Ttcb8ImE7Iwn2YoldHUqdnA',
  enterprise: 'price_1Ttcb8ImE7Iwn2YobyvWIwCA',
};

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });

    const empresaId = user.empresa_id;
    if (!empresaId) return Response.json({ error: 'Usuário sem empresa vinculada' }, { status: 400 });

    const body = await req.json();
    const plano = body?.plano;
    const priceId = PRECOS[plano];
    if (!priceId) return Response.json({ error: 'Plano inválido' }, { status: 400 });

    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
    const origin = req.headers.get('origin') || 'https://app.base44.com';

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      subscription_data: {
        metadata: {
          base44_app_id: Deno.env.get('BASE44_APP_ID'),
          empresa_id: empresaId,
          plano,
        },
      },
      metadata: {
        base44_app_id: Deno.env.get('BASE44_APP_ID'),
        empresa_id: empresaId,
        plano,
      },
      success_url: `${origin}/assinatura?status=sucesso`,
      cancel_url: `${origin}/assinatura?status=cancelado`,
    });

    return Response.json({ url: session.url, session_id: session.id });
  } catch (error) {
    console.error('stripe-subscription-checkout error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});