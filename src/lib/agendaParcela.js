import { base44 } from '@/api/base44Client';

// Mesmo rótulo usado na geração das parcelas (Contratos) para o compromisso da Agenda
export function tituloEventoParcela(numero) {
  const n = Number(numero) || 0;
  const label = n === 0
    ? 'Entrada'
    : (n >= 900 ? `Reforço #${n - 900}` : (n >= 200 ? `C2 #${n - 200}` : `#${n}`));
  return `Vencimento Parcela ${label}`;
}

// Baixa na Agenda o compromisso de vencimento vinculado à parcela quitada
export async function baixarEventoDaParcela(parcela, usuario) {
  if (!parcela?.contrato_id) return 0;
  const res = await base44.entities.Evento.filter(
    { contrato_id: parcela.contrato_id, tipo: 'vencimento_parcela', status: 'pendente' },
    { limit: 200 }
  );
  const lista = Array.isArray(res) ? res : (res?.items || []);
  if (!lista.length) return 0;

  const titulo = tituloEventoParcela(parcela.numero_parcela);
  const venc = (parcela.data_vencimento || '').slice(0, 10);
  const porTitulo = lista.find((e) => e.titulo === titulo);
  const porData = venc ? lista.find((e) => (e.data_hora || '').slice(0, 10) === venc) : null;
  const alvo = porTitulo || porData;
  if (!alvo) return 0;

  await base44.entities.Evento.update(alvo.id, {
    status: 'concluido',
    resolucao: 'pagamento_confirmado',
    data_resolucao: new Date().toISOString(),
    resolvido_por: usuario?.full_name || usuario?.email || '',
  });
  return 1;
}