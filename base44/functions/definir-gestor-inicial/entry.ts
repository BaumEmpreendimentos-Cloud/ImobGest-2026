import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let body = {};
    try { body = await req.json(); } catch (e) {}
    const nome = (body.nome && String(body.nome).trim()) || '';
    const role = (body.role && String(body.role)) || 'gestor';

    const upd = { role };
    if (nome) upd.full_name = nome;

    const updated = await base44.asServiceRole.entities.User.update(user.id, upd);
    return Response.json({ user: updated });
  } catch (error) {
    console.error('definir-gestor-inicial:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});