import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';
import Stripe from 'npm:stripe@17.3.1';

function mapStatus(status) {
  if (status === 'active') return 'ativa';
  if (status === 'past_due' || status === 'unpaid') return 'atrasada';
  if (status === 'canceled' || status === 'incomplete_expired') return 'cancelada';
  if (status === 'trialing') return 'trial';
  return 'ativa';
}

async function syncEmpresa(base44, stripe, subscriptionId) {
  const sub = await stripe.subscriptions.retrieve(subscriptionId);
  const empresaId = sub.metadata?.empresa_id;
  if (!empresaId) return;
  const plano = sub.metadata?.plano || 'basico';
  const item = sub.items?.data?.[0];
  const valor = item?.price?.unit_amount ? item.price.unit_amount / 100 : null;
  const payload = {
    stripe_subscription_id: sub.id,
    stripe_customer_id: sub.customer,
    plano,
    plano_status: mapStatus(sub.status),
    proxima_cobranca: sub.current_period_end
      ? new Date(sub.current_period_end * 1000).toISOString().split('T')[0]
      : null,
  };
  if (valor != null) payload.valor_mensal = valor;
  await base44.asServiceRole.entities.Empresa.update(empresaId, payload).catch((e) => {
    console.error('syncEmpresa update falhou:', e?.message || e);
  });
}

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
      if (session.mode === 'subscription' && session.subscription) {
        await syncEmpresa(base44, stripe, session.subscription);
      } else {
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
    } else if (event.type === 'invoice.paid') {
      const invoice = event.data.object;
      if (invoice.subscription) {
        await syncEmpresa(base44, stripe, invoice.subscription);
      }
    } else if (event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') {
      const sub = event.data.object;
      await syncEmpresa(base44, stripe, sub.id);
    }

    return Response.json({ received: true });
  } catch (error) {
    console.error('stripe-webhook error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});