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
    const isAdmin = user.role === 'admin';

    let target;
    if (body.id) {
      target = await base44.asServiceRole.entities.User.get(body.id);
    } else if (body.email) {
      const found = await base44.asServiceRole.entities.User.filter({ email: body.email });
      target = found && found[0];
    }
    if (!target) return Response.json({ error: 'Usuário não encontrado.' }, { status: 404 });

    // não-admin só pode tocar usuários da própria empresa (convite novo começa sem empresa_id)
    if (!isAdmin && target.empresa_id && target.empresa_id !== user.empresa_id) {
      return Response.json({ error: 'Sem permissão sobre este usuário.' }, { status: 403 });
    }

    const upd = {};
    if (body.nome) upd.full_name = body.nome;
    upd.empresa_id = isAdmin ? (body.empresa_id || target.empresa_id || '') : (user.empresa_id || '');
    // Atribuição de papel só é permitida para administradores da plataforma.
    // Gestores nunca podem promover usuários a 'admin'.
    if (body.role) {
      if (!isAdmin) {
        return Response.json({ error: 'Gestores não podem alterar o papel de usuários.' }, { status: 403 });
      }
      const allowedRoles = ['gestor', 'financeiro', 'usuario', 'corretor', 'admin'];
      const reqRole = String(body.role);
      if (!allowedRoles.includes(reqRole)) {
        return Response.json({ error: 'Papel inválido.' }, { status: 400 });
      }
      upd.role = reqRole;
    }
    if (body.paginas_extras) upd.paginas_extras = body.paginas_extras;
    if (body.telefone !== undefined) upd.telefone = String(body.telefone || '').replace(/\D/g, '');

    const updated = await base44.asServiceRole.entities.User.update(target.id, upd);
    return Response.json({ user: updated });
  } catch (error) {
    console.error('link-usuario:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});