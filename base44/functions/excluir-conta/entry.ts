import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Self-service account deletion (app store / Play Store mandate).
    // Removes the authenticated user's own account. This is intentionally
    // distinct from excluir-usuario (admin deletes others, self blocked).
    try {
      await base44.asServiceRole.entities.Convite.deleteMany({ email: user.email, status: 'pendente' });
    } catch (e) {
      console.error('limpar convites:', e);
    }

    await base44.asServiceRole.entities.User.delete(user.id);
    return Response.json({ ok: true });
  } catch (error) {
    console.error('excluir-conta:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});