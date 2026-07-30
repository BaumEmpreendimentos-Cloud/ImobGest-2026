import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { usuario_ids, titulo, descricao, conversa_id } = body;

    if (!Array.isArray(usuario_ids) || usuario_ids.length === 0) {
      return Response.json({ error: 'Lista de usuários é obrigatória' }, { status: 400 });
    }
    if (!titulo) {
      return Response.json({ error: 'Título é obrigatório' }, { status: 400 });
    }

    // Admin can notify only gestors; company users can notify only same-empresa users
    let validUsers;
    if (user.role === 'admin') {
      const allUsers = await base44.asServiceRole.entities.User.list();
      validUsers = allUsers.filter(u => u.role === 'gestor');
    } else {
      validUsers = await base44.asServiceRole.entities.User.filter({ empresa_id: user.empresa_id });
    }
    const validIds = new Set(validUsers.map(u => u.id));

    // Filter to valid users and exclude sender
    const targetIds = usuario_ids.filter(id => validIds.has(id) && id !== user.id);

    if (targetIds.length === 0) {
      return Response.json({ success: true, count: 0 });
    }

    const now = new Date().toISOString();
    const notifications = targetIds.map(uid => ({
      empresa_id: user.empresa_id || null,
      usuario_id: uid,
      titulo,
      descricao: descricao || '',
      conversa_id: conversa_id || null,
      lida: false,
      data: now
    }));

    await base44.asServiceRole.entities.Notificacao.bulkCreate(notifications);

    return Response.json({ success: true, count: notifications.length });
  } catch (error) {
    console.error('enviar-notificacao:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});