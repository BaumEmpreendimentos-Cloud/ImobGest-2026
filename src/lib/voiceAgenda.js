// Interpreta uma frase falada em português e extrai os dados de um compromisso.
// Ex.: "reunião de obra amanhã às 14 horas, me avise a cada 4 horas"

const pad = (n) => String(n).padStart(2, '0');

export function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function toDateInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseVoiceAgenda(texto, base = new Date()) {
  const original = (texto || '').trim();
  let t = original.toLowerCase();

  // Frequência dos alertas
  let alerta_frequencia = 'diario';
  let alerta_intervalo_horas = null;

  const mCada = t.match(/a cada\s+(\d{1,2})\s*(?:h\b|hora|horas)?/);
  if (mCada) {
    alerta_frequencia = 'horas';
    alerta_intervalo_horas = Math.max(1, Math.min(24, Number(mCada[1]) || 1));
    t = t.replace(mCada[0], ' ');
  }
  if (/diari|todo dia|todos os dias/.test(t)) alerta_frequencia = 'diario';
  if (/imediato|na hora|assim que/.test(t)) alerta_frequencia = 'imediato';

  // Data
  const data = new Date(base);
  const mDia = t.match(/dia\s+(\d{1,2})/);
  if (/amanh[ãa]/.test(t)) {
    data.setDate(data.getDate() + 1);
  } else if (mDia) {
    data.setDate(Math.max(1, Math.min(31, Number(mDia[1]))));
  }

  // Hora
  let hora = null;
  let minuto = 0;
  const mHoraTexto = t.match(/(?:^|\s)(?:às|as|pelas)\s+(\d{1,2})(?::(\d{2}))?/);
  const mHoraNum = t.match(/(\d{1,2}):(\d{2})/);
  if (mHoraTexto) {
    hora = Number(mHoraTexto[1]);
    minuto = Number(mHoraTexto[2] || 0);
  } else if (mHoraNum) {
    hora = Number(mHoraNum[1]);
    minuto = Number(mHoraNum[2]);
  }
  if (hora != null && hora <= 23) {
    data.setHours(hora, minuto, 0, 0);
  }

  // Título sem as instruções de data/frequência
  let titulo = original
    .replace(/a cada\s+\d{1,2}\s*(?:h\b|hora|horas)?/gi, ' ')
    .replace(/\b(amanh[ãa]|hoje)\b/gi, ' ')
    .replace(/dia\s+\d{1,2}/gi, ' ')
    .replace(/(?:^|\s)(?:às|as|pelas)\s+\d{1,2}(?::\d{2})?/gi, ' ')
    .replace(/\b\d{1,2}:\d{2}\b/g, ' ')
    .replace(/\b(diariamente|di[áa]rio|todo dia|todos os dias|me avise|avisar|alertar|alerta|lembrar|lembrete)\b/gi, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s,;.-]+|[\s,;.-]+$/g, '')
    .trim();

  if (titulo) titulo = titulo.charAt(0).toUpperCase() + titulo.slice(1);

  return {
    titulo: titulo || 'Novo compromisso',
    data_hora: toLocalInput(data.toISOString()),
    alerta_frequencia,
    alerta_intervalo_horas,
  };
}