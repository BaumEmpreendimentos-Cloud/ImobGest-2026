import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Busca convites pendentes para o e-mail do usuário recém-cadastrado
    const convites = await base44.asServiceRole.entities.Convite.filter({
      email: user.email,
      status: 'pendente'
    });

    if (!convites || convites.length === 0) {
      return Response.json({ aplicado: false, message: 'Nenhum convite pendente.' });
    }

    const convite = convites[0];
    const upd = {
      empresa_id: convite.empresa_id,
      role: convite.role,
      paginas_extras: convite.paginas_extras || []
    };
    if (convite.nome) upd.full_name = convite.nome;

    const updated = await base44.asServiceRole.entities.User.update(user.id, upd);

    // Marca todos os convites pendentes deste e-mail como aplicados
    await base44.asServiceRole.entities.Convite.updateMany(
      { email: user.email, status: 'pendente' },
      { $set: { status: 'aplicado' } }
    );

    return Response.json({ aplicado: true, user: updated });
  } catch (error) {
    console.error('aplicar-convite:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});