import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin' && user.role !== 'gestor') {
      return Response.json({ error: 'Sem permissão.' }, { status: 403 });
    }

    const body = await req.json();
    const targetId = body.id;
    if (!targetId) return Response.json({ error: 'ID obrigatório.' }, { status: 400 });
    if (targetId === user.id) {
      return Response.json({ error: 'Você não pode excluir a si mesmo.' }, { status: 400 });
    }

    const target = await base44.asServiceRole.entities.User.get(targetId);
    if (!target) return Response.json({ error: 'Usuário não encontrado.' }, { status: 404 });

    if (target.role === 'admin' && user.role !== 'admin') {
      return Response.json({ error: 'Sem permissão para excluir administrador.' }, { status: 403 });
    }
    if (user.role === 'gestor' && target.empresa_id !== user.empresa_id) {
      return Response.json({ error: 'Sem permissão sobre este usuário.' }, { status: 403 });
    }

    // Limpa convites pendentes deste e-mail e remove o usuário
    try {
      await base44.asServiceRole.entities.Convite.deleteMany({ email: target.email, status: 'pendente' });
    } catch (e) {
      console.error('limpar convites:', e);
    }

    await base44.asServiceRole.entities.User.delete(targetId);
    return Response.json({ ok: true });
  } catch (error) {
    console.error('excluir-usuario:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});