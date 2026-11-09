import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';

const GRAPH = 'https://graph.facebook.com/v21.0';
const MENSAGEM_PADRAO =
  'Olá! Lembrete do compromisso "{titulo}" marcado para {data}{projeto}. Qualquer dúvida estou à disposição.';

function apenasDigitos(valor) {
  return String(valor || '').replace(/\D/g, '');
}

function normalizarNumero(numero) {
  const d = apenasDigitos(numero);
  if (!d) return '';
  if (d.length <= 11) return `55${d}`;
  return d;
}

function aplicarTemplate(template, variaveis) {
  return String(template || '').replace(/\{(\w+)\}/g, (_, chave) => {
    const valor = variaveis[chave];
    return valor == null ? '' : String(valor);
  });
}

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
    return FORMATADOR.format(new Date(iso)).replace(',', '');
  } catch (e) {
    return '';
  }
}

async function enviarMensagem(phoneNumberId, token, para, texto) {
  const resp = await fetch(`${GRAPH}/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: para,
      type: 'text',
      text: { preview_url: false, body: texto },
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (resp.ok) return { ok: true };
  const detalhe = await resp.text().catch(() => '');
  return { ok: false, erro: `${resp.status}: ${String(detalhe).slice(0, 200)}` };
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const agora = new Date();
    const limite = new Date(agora.getTime() + 60 * 60 * 1000);

    const pagina = await base44.asServiceRole.entities.Evento.filter(
      {
        status: 'pendente',
        data_hora: { $gte: agora.toISOString(), $lte: limite.toISOString() },
      },
      { sort: 'data_hora', limit: 50 }
    );
    const candidatos = Array.isArray(pagina) ? pagina : pagina.items || [];
    const eventos = candidatos.filter(
      (e) => e.whatsapp_lembrete_ativo !== false && !e.whatsapp_lembrete_enviado
    );

    if (eventos.length === 0) {
      return Response.json({ total: 0, enviados: 0, falhas: 0, ignorados: 0 });
    }

    let token = '';
    try {
      token = secrets.get('WHATSAPP_TOKEN') || '';
    } catch (e) {
      token = '';
    }
    if (!token) {
      console.warn('WHATSAPP_TOKEN não configurado: nenhum lembrete enviado.');
      return Response.json({
        total: eventos.length,
        enviados: 0,
        falhas: 0,
        ignorados: eventos.length,
        motivo: 'token_ausente',
      });
    }

    const configsBrutas = await base44.asServiceRole.entities.ConfigWhatsApp.list('-created_date', 200);
    const configs = Array.isArray(configsBrutas) ? configsBrutas : configsBrutas.items || [];
    const configPorEmpresa = {};
    configs.forEach((c) => {
      if (c.empresa_id && !configPorEmpresa[c.empresa_id]) configPorEmpresa[c.empresa_id] = c;
    });

    const responsavelIds = [...new Set(eventos.map((e) => e.responsavel_id).filter(Boolean))];
    let usuarios = [];
    if (responsavelIds.length) {
      const resUsuarios = await base44.asServiceRole.entities.User.filter({
        id: { $in: responsavelIds },
      });
      usuarios = Array.isArray(resUsuarios) ? resUsuarios : resUsuarios.items || [];
    }
    const usuarioPorId = {};
    usuarios.forEach((u) => {
      usuarioPorId[u.id] = u;
    });

    const empreendimentoIds = [...new Set(eventos.map((e) => e.empreendimento_id).filter(Boolean))];
    let empreendimentos = [];
    if (empreendimentoIds.length) {
      const resEmps = await base44.asServiceRole.entities.Empreendimento.filter({
        id: { $in: empreendimentoIds },
      });
      empreendimentos = Array.isArray(resEmps) ? resEmps : resEmps.items || [];
    }
    const nomePorEmpreendimento = {};
    empreendimentos.forEach((e) => {
      nomePorEmpreendimento[e.id] = e.nome;
    });

    const resultado = { total: eventos.length, enviados: 0, falhas: 0, ignorados: 0 };

    for (let i = 0; i < eventos.length; i += 6) {
      const lote = eventos.slice(i, i + 6);
      await Promise.allSettled(
        lote.map(async (evento) => {
          const config = configPorEmpresa[evento.empresa_id];
          if (
            !config ||
            config.ativo === false ||
            config.lembrete_automatico === false ||
            !config.phone_number_id
          ) {
            resultado.ignorados += 1;
            return;
          }

          const responsavel = evento.responsavel_id ? usuarioPorId[evento.responsavel_id] : null;
          const destinatario = normalizarNumero(
            evento.whatsapp_destinatario || (responsavel ? responsavel.telefone : '')
          );
          if (!destinatario) {
            resultado.ignorados += 1;
            return;
          }

          const nomeProjeto = nomePorEmpreendimento[evento.empreendimento_id];
          const mensagem = aplicarTemplate(config.mensagem_lembrete || MENSAGEM_PADRAO, {
            titulo: evento.titulo,
            data: formatarData(evento.data_hora),
            projeto: nomeProjeto ? ` — ${nomeProjeto}` : '',
          });

          try {
            const envio = await enviarMensagem(
              String(config.phone_number_id),
              token,
              destinatario,
              mensagem
            );
            if (envio.ok) {
              resultado.enviados += 1;
              await base44.asServiceRole.entities.Evento.update(evento.id, {
                whatsapp_lembrete_enviado: true,
                whatsapp_lembrete_data: new Date().toISOString(),
                whatsapp_lembrete_erro: '',
              });
            } else {
              resultado.falhas += 1;
              console.error('Falha ao enviar lembrete:', evento.id, envio.erro);
              await base44.asServiceRole.entities.Evento.update(evento.id, {
                whatsapp_lembrete_erro: envio.erro,
              });
            }
          } catch (erro) {
            resultado.falhas += 1;
            console.error('Erro no envio do lembrete:', evento.id, erro.message);
            await base44.asServiceRole.entities.Evento.update(evento.id, {
              whatsapp_lembrete_erro: String(erro.message || 'Erro no envio').slice(0, 200),
            }).catch(() => {});
          }
        })
      );
    }

    return Response.json(resultado);
  } catch (error) {
    console.error('enviar-lembretes-whatsapp:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}