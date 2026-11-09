// Utilitários de WhatsApp: monta links wa.me sem depender de API externa.

export function apenasDigitos(valor) {
  return String(valor || '').replace(/\D/g, '');
}

// Garante DDI 55 quando o número vier só com DDD + número
export function normalizarNumero(numero) {
  const d = apenasDigitos(numero);
  if (!d) return '';
  if (d.length <= 11) return `55${d}`;
  return d;
}

export function formatarNumero(numero) {
  const d = apenasDigitos(numero);
  if (d.length === 13) {
    return `+${d.slice(0, 2)} (${d.slice(2, 4)}) ${d.slice(4, 9)}-${d.slice(9)}`;
  }
  if (d.length === 12) {
    return `+${d.slice(0, 2)} (${d.slice(2, 4)}) ${d.slice(4, 8)}-${d.slice(8)}`;
  }
  if (d.length === 11) {
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }
  return numero || '';
}

export function aplicarTemplate(template, variaveis = {}) {
  return String(template || '').replace(/\{(\w+)\}/g, (_, chave) => {
    const valor = variaveis[chave];
    return valor == null ? '' : String(valor);
  });
}

export function buildWhatsAppUrl(numero, mensagem) {
  const n = normalizarNumero(numero);
  const texto = mensagem ? `?text=${encodeURIComponent(mensagem)}` : '';
  return `https://wa.me/${n}${texto}`;
}

export const MENSAGEM_PADRAO =
  'Olá! Lembrete do compromisso "{titulo}" marcado para {data}{projeto}. Qualquer dúvida estou à disposição.';

export const REDE_LABELS = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  linkedin: 'LinkedIn',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  site: 'Site / Blog',
};