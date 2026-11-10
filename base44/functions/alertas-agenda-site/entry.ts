import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const HORA = 60 * 60 * 1000;

const FORMATADOR = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function formatarData(iso) {
  if (!iso) return '';
  try {
    return FORMATADOR.format(new Date(iso)).replace(',', ' às');
  } catch (e) {
    return '';
  }
}

function listar(resultado) {
  return Array.isArray(resultado) ? resultado : resultado.items || [];
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const agora = new Date();

    const pagina = await base44.asServiceRole.entities.Evento.filter(
      { status: 'pendente', data_hora: { $lte: agora.toISOString() } },
      { sort: '-data_hora', limit: 200 }
    );
    const eventos = listar(pagina).filter((e) => e.alerta_ativo !== false);

    const vencidos = eventos.filter((evento) => {
      if (!evento.ultimo_alerta) return true;
      const ultimo = new Date(evento.ultimo_alerta).getTime();
      if (Number.isNaN(ultimo)) return true;
      const frequencia = evento.alerta_frequencia || 'diario';
      let intervalo = 24 * HORA;
      if (frequencia === 'imediato') intervalo = Number.POSITIVE_INFINITY;
      else if (frequencia === 'horas') intervalo = (Number(evento.alerta_intervalo_horas) || 4) * HORA;
      return agora.getTime() - ultimo >= intervalo;
    });

    if (vencidos.length === 0) {
      return Response.json({ total: eventos.length, eventos: 0, alertas: 0 });
    }

    const empresas = [...new Set(vencidos.map((e) => e.empresa_id).filter(Boolean))];
    const gestoresPorEmpresa = {};
    if (empresas.length) {
      const resUsuarios = await base44.asServiceRole.entities.User.filter({
        empresa_id: { $in: empresas },
      });
      listar(resUsuarios).forEach((u) => {
        if (!u.empresa_id) return;
        if (u.role !== 'gestor' && u.role !== 'admin') return;
        if (!gestoresPorEmpresa[u.empresa_id]) gestoresPorEmpresa[u.empresa_id] = [];
        gestoresPorEmpresa[u.empresa_id].push(u.id);
      });
    }

    const empreendimentoIds = [...new Set(vencidos.map((e) => e.empreendimento_id).filter(Boolean))];
    const nomeProjeto = {};
    if (empreendimentoIds.length) {
      const resEmps = await base44.asServiceRole.entities.Empreendimento.filter({
        id: { $in: empreendimentoIds },
      });
      listar(resEmps).forEach((e) => {
        nomeProjeto[e.id] = e.nome;
      });
    }

    const notificacoes = [];
    const atualizacoes = [];

    vencidos.forEach((evento) => {
      const destinatarios = evento.responsavel_id
        ? [evento.responsavel_id]
        : gestoresPorEmpresa[evento.empresa_id] || [];
      if (!destinatarios.length) return;

      const projeto = nomeProjeto[evento.empreendimento_id];
      const descricao = `${formatarData(evento.data_hora)}${projeto ? ` · ${projeto}` : ''}`;
      const titulo = evento.titulo ? `Agenda: ${evento.titulo}` : 'Agenda: compromisso';

      destinatarios.forEach((uid) => {
        notificacoes.push({
          empresa_id: evento.empresa_id || null,
          usuario_id: uid,
          evento_id: evento.id,
          titulo,
          descricao,
          conversa_id: null,
          lida: false,
          data: agora.toISOString(),
        });
      });

      atualizacoes.push({ id: evento.id, ultimo_alerta: agora.toISOString() });
    });

    if (notificacoes.length === 0) {
      return Response.json({ total: eventos.length, eventos: 0, alertas: 0 });
    }

    await base44.asServiceRole.entities.Notificacao.bulkCreate(notificacoes);
    await base44.asServiceRole.entities.Evento.bulkUpdate(atualizacoes);

    return Response.json({
      total: eventos.length,
      eventos: atualizacoes.length,
      alertas: notificacoes.length,
    });
  } catch (error) {
    console.error('alertas-agenda-site:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}