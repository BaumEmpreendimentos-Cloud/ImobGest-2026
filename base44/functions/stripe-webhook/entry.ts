import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';
import Stripe from 'npm:stripe@17.3.1';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
    const signature = req.headers.get('stripe-signature');
    const rawBody = await req.text();

    let event;
    try {
      event = await stripe.webhooks.constructEventAsync(
        rawBody,
        signature,
        Deno.env.get('STRIPE_WEBHOOK_SECRET')
      );
    } catch (err) {
      console.error('stripe-webhook assinatura inválida:', err.message);
      return Response.json({ error: 'Assinatura inválida' }, { status: 400 });
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const parcelaId = session.metadata?.parcela_id;
      if (parcelaId) {
        const parcela = await base44.asServiceRole.entities.Parcela.get(parcelaId).catch(() => null);
        const today = new Date().toISOString().split('T')[0];
        const valor = (session.amount_total || 0) / 100;

        if (parcela) {
          await base44.asServiceRole.entities.Parcela.update(parcelaId, {
            status: 'paga',
            data_pagamento: today,
            valor_pago: valor,
          });
        }

        await base44.asServiceRole.entities.LancamentoFinanceiro.create({
          tipo: 'receita',
          categoria: 'vendas',
          descricao: `Pagamento online - Parcela ${parcela?.numero_parcela || ''}`,
          valor,
          data_pagamento: today,
          status: 'pago',
          comprador_id: parcela?.comprador_id || session.metadata?.comprador_id || '',
          contrato_id: parcela?.contrato_id || session.metadata?.contrato_id || '',
          empreendimento_id: parcela?.empreendimento_id || session.metadata?.empreendimento_id || '',
          empresa_id: parcela?.empresa_id || session.metadata?.empresa_id || '',
        });
      }
    }

    return Response.json({ received: true });
  } catch (error) {
    console.error('stripe-webhook error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});