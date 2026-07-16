import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin' && user.role !== 'gestor') {
      return Response.json({ error: 'Sem permissão.' }, { status: 403 });
    }
    let users;
    if (user.role === 'admin') {
      users = await base44.asServiceRole.entities.User.list();
    } else {
      users = await base44.asServiceRole.entities.User.filter({ empresa_id: user.empresa_id });
    }
    return Response.json({ users });
  } catch (error) {
    console.error('listar-usuarios:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});