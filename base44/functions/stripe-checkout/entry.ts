import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';
import Stripe from 'npm:stripe@17.3.1';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });

    const body = await req.json();
    const parcelaId = body?.parcela_id;
    if (!parcelaId) return Response.json({ error: 'parcela_id é obrigatório' }, { status: 400 });

    const parcela = await base44.entities.Parcela.get(parcelaId);
    if (!parcela) return Response.json({ error: 'Parcela não encontrada' }, { status: 404 });

    let contrato = null;
    let comprador = null;
    if (parcela.contrato_id) {
      try { contrato = await base44.entities.Contrato.get(parcela.contrato_id); } catch {}
    }
    if (parcela.comprador_id) {
      try { comprador = await base44.entities.Comprador.get(parcela.comprador_id); } catch {}
    }

    const valor = parcela.valor_atualizado || parcela.valor_original || 0;
    if (valor <= 0) return Response.json({ error: 'Valor da parcela inválido' }, { status: 400 });

    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
    const descricao = `Parcela ${parcela.numero_parcela}${contrato ? ' - Contrato ' + contrato.numero_contrato : ''}${comprador ? ' - ' + comprador.nome : ''}`;
    const origin = req.headers.get('origin') || 'https://app.base44.com';

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'brl',
          product_data: { name: descricao },
          unit_amount: Math.round(valor * 100),
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${origin}/parcelas?pagamento=sucesso`,
      cancel_url: `${origin}/parcelas?pagamento=cancelado`,
      metadata: {
        base44_app_id: Deno.env.get('BASE44_APP_ID'),
        parcela_id: parcelaId,
        contrato_id: parcela.contrato_id || '',
        comprador_id: parcela.comprador_id || '',
        empreendimento_id: parcela.empreendimento_id || '',
        empresa_id: parcela.empresa_id || '',
      },
    });

    return Response.json({ url: session.url, session_id: session.id });
  } catch (error) {
    console.error('stripe-checkout error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});