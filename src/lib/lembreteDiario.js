import { base44 } from '@/api/base44Client';

const HORA_LEMBRETE = 9;

const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const hoje = () => isoLocal(new Date());

export const amanha = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return isoLocal(d);
};

export const dataHoraLembrete = (data) => new Date(`${data}T0${HORA_LEMBRETE}:00:00`).toISOString();

export const tituloLembrete = (comentario) => {
  const texto = (comentario || '').replace(/\s+/g, ' ').trim();
  if (!texto) return 'Anotação do Diário de Obra';
  return `Diário: ${texto.length > 70 ? `${texto.slice(0, 70)}…` : texto}`;
};

export async function criarLembrete({ diarioId, data, comentario, empreendimentoId, empresaId, userId, userName }) {
  return base44.entities.Evento.create({
    empresa_id: empresaId,
    diario_id: diarioId,
    titulo: tituloLembrete(comentario),
    descricao: comentario || '',
    tipo: 'outro',
    data_hora: dataHoraLembrete(data),
    empreendimento_id: empreendimentoId || '',
    status: 'pendente',
    prioridade: 'media',
    responsavel_id: userId || '',
    responsavel_nome: userName || '',
    origem: 'sistema',
  });
}

export async function atualizarLembrete(eventoId, data) {
  await base44.entities.Evento.update(eventoId, { data_hora: dataHoraLembrete(data) });
}

// Reagendamento feito na Agenda reflete na data do diário
export async function sincronizarDiarioPeloEvento(evento) {
  if (!evento?.diario_id || !evento?.data_hora) return;
  await base44.entities.DiarioObra.update(evento.diario_id, { data_notificacao: isoLocal(new Date(evento.data_hora)) });
}