const MAX_EVENTOS = 200;

function addUnidade(data, frequencia, passo) {
  const d = new Date(data);
  if (frequencia === 'semanal') {
    d.setDate(d.getDate() + 7 * passo);
    return d;
  }
  if (frequencia === 'anual') {
    d.setFullYear(d.getFullYear() + passo);
    return d;
  }
  // mensal: mantém o dia do mês, ajustando quando o mês é mais curto
  const dia = d.getDate();
  const alvo = new Date(d);
  alvo.setDate(1);
  alvo.setMonth(alvo.getMonth() + passo);
  const ultimoDia = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate();
  alvo.setDate(Math.min(dia, ultimoDia));
  return alvo;
}

/**
 * Gera as datas sucessivas de um compromisso recorrente.
 * Retorna as datas extras (a primeira é o próprio evento salvo).
 */
export function gerarDatasRecorrencia({ data_hora, frequencia, fim_tipo, data_fim, quantidade }) {
  if (!data_hora || !frequencia || frequencia === 'unico') return [];

  const inicio = new Date(data_hora);
  if (Number.isNaN(inicio.getTime())) return [];

  const datas = [];
  const qtdTotal = Math.max(1, Number(quantidade) || 1);
  const limiteData = data_fim ? new Date(`${data_fim}T23:59:59`) : null;

  for (let passo = 1; passo < MAX_EVENTOS; passo += 1) {
    if (fim_tipo === 'quantidade' && passo >= qtdTotal) break;
    const proxima = addUnidade(inicio, frequencia, passo);
    if (fim_tipo === 'data') {
      if (!limiteData || Number.isNaN(limiteData.getTime()) || proxima > limiteData) break;
    }
    datas.push(proxima.toISOString());
  }

  return datas;
}

export const FREQUENCIAS_RECORRENCIA = [
  { value: 'unico', label: 'Evento único (não repete)' },
  { value: 'semanal', label: 'Semanal' },
  { value: 'mensal', label: 'Mensal' },
  { value: 'anual', label: 'Anual' },
];