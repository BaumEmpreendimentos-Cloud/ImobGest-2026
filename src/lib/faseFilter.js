import { getEmpresaId, getRole } from '@/lib/empresaContext';

/**
 * Filters out global template fases (empresa_id: null) when the company
 * already has its own company-specific fases. This prevents global templates
 * created by the support manager from affecting existing companies.
 * Admins always see everything.
 */
export function filterFasesByEmpresa(fases, empresaId, role) {
  const eid = empresaId ?? getEmpresaId();
  const r = role ?? getRole();
  if (r === 'admin') return fases;
  if (!eid) return fases;
  const companyFases = fases.filter(f => f.empresa_id && f.empresa_id === eid);
  return companyFases.length > 0 ? companyFases : fases;
}