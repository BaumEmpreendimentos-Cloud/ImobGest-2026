import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let users;
    if (user.role === 'admin') {
      const allUsers = await base44.asServiceRole.entities.User.list();
      users = allUsers.filter(u => u.role === 'gestor');
    } else {
      users = await base44.asServiceRole.entities.User.filter({ empresa_id: user.empresa_id });
    }

    const minimal = users.map(u => ({
      id: u.id,
      full_name: u.full_name,
      email: u.email,
      role: u.role,
      empresa_id: u.empresa_id
    }));

    return Response.json({ users: minimal });
  } catch (error) {
    console.error('listar-usuarios-empresa:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});