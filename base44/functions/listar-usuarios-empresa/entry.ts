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
      // Garante o vínculo da empresa: nunca devolve usuários de outras empresas
      let empresaId = user.empresa_id || user.data?.empresa_id || null;
      if (!empresaId) {
        const fresh = await base44.asServiceRole.entities.User.get(user.id).catch(() => null);
        empresaId = fresh?.empresa_id || null;
      }
      if (!empresaId) {
        return Response.json({ users: [] });
      }
      users = await base44.asServiceRole.entities.User.filter({ empresa_id: empresaId });
    }

    const minimal = users.map(u => ({
      id: u.id,
      full_name: u.full_name,
      email: u.email,
      role: u.role,
      empresa_id: u.empresa_id,
      telefone: u.telefone || ''
    }));

    return Response.json({ users: minimal });
  } catch (error) {
    console.error('listar-usuarios-empresa:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});