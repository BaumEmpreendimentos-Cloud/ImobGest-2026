import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { CreditCard, CheckCircle2, AlertCircle, Calendar, Loader2, Crown } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/format';

const PLANOS = [
  { id: 'basico', nome: 'Básico', valor: 50, descricao: '1 a 3 usuários da empresa · até 3 corretores.' },
  { id: 'profissional', nome: 'Profissional', valor: 100, descricao: '4 a 5 usuários da empresa · até 5 corretores.' },
  { id: 'master', nome: 'Master', valor: 200, descricao: '5 a 10 usuários da empresa · até 10 corretores.' },
];

const STATUS_STYLE = {
  trial: 'bg-blue-100 text-blue-700',
  ativa: 'bg-green-100 text-green-700',
  atrasada: 'bg-red-100 text-red-700',
  cancelada: 'bg-slate-200 text-slate-600',
};
const STATUS_LABEL = {
  trial: 'Trial',
  ativa: 'Ativa',
  atrasada: 'Atrasada',
  cancelada: 'Cancelada',
};

export default function Assinatura() {
  const { user } = useAuth();
  const [empresa, setEmpresa] = useState(null);
  const [loading, setLoading] = useState(true);
  const [assinando, setAssinando] = useState(null);
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      if (user?.empresa_id) setEmpresa(await base44.entities.Empresa.get(user.empresa_id));
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const status = urlParams.get('status');
    if (status === 'sucesso') setMsg('Assinatura iniciada com sucesso! A cobrança mensal está ativa.');
    if (status === 'cancelado') setMsg('Assinatura cancelada antes de concluir.');
    load();
  }, [user?.empresa_id]);

  const assinar = async (planoId) => {
    if (window.self !== window.top) {
      alert('A assinatura funciona apenas com o app publicado. Publique o app e abra em uma nova aba para assinar.');
      return;
    }
    setAssinando(planoId);
    try {
      const res = await base44.functions.invoke('stripe-subscription-checkout', { plano: planoId });
      if (res?.data?.url) {
        window.location.href = res.data.url;
      } else {
        alert('Não foi possível gerar o link de assinatura.');
      }
    } catch (e) {
      alert('Erro ao iniciar assinatura: ' + (e?.message || 'erro'));
    } finally {
      setAssinando(null);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin text-slate-300" /></div>;

  const ativa = empresa?.plano_status === 'ativa' || empresa?.plano_status === 'trial';

  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-lg bg-[#1B3A5C] flex items-center justify-center">
          <Crown className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Assinatura</h1>
          <p className="text-sm text-slate-500">Plano e cobrança mensal da sua empresa</p>
        </div>
      </div>

      {msg && (
        <div className="mb-4 p-3 rounded-lg bg-blue-50 text-blue-700 text-sm border border-blue-200">{msg}</div>
      )}

      <Card className="mb-6">
        <CardContent className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-400 mb-1">Status atual</p>
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-bold text-slate-800 capitalize">{empresa?.plano || 'trial'}</h2>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_STYLE[empresa?.plano_status] || STATUS_STYLE.trial}`}>
                  {STATUS_LABEL[empresa?.plano_status] || 'Trial'}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
              <div className="text-slate-400">Valor mensal</div>
              <div className="font-medium text-right">{empresa?.valor_mensal ? formatCurrency(empresa.valor_mensal) : '-'}</div>
              <div className="text-slate-400 flex items-center gap-1"><Calendar className="w-3 h-3" /> Próxima cobrança</div>
              <div className="font-medium text-right">{empresa?.proxima_cobranca ? formatDate(empresa.proxima_cobranca) : '-'}</div>
            </div>
          </div>
          {ativa ? (
            <>
              {empresa?.plano_status === 'trial' && (() => {
                const hoje = new Date(); hoje.setHours(0,0,0,0);
                const fim = empresa?.trial_fim ? new Date(empresa.trial_fim + 'T00:00:00') : null;
                const diasRestantes = fim ? Math.ceil((fim - hoje) / 86400000) : null;
                const expirado = diasRestantes !== null && diasRestantes <= 0;
                return (
                  <div className={`mt-4 p-3 rounded-lg text-sm flex items-start gap-2 ${expirado ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-blue-50 text-blue-700 border border-blue-200'}`}>
                    {expirado ? <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> : <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-500" />}
                    <div>
                      <p className="font-medium">
                        {expirado
                          ? 'Seu período de teste de 30 dias terminou.'
                          : `Período de teste: ${diasRestantes} ${diasRestantes === 1 ? 'dia restante' : 'dias restantes'}.`}
                      </p>
                      {empresa?.trial_fim && <p className="text-xs mt-0.5 opacity-80">Término: {formatDate(empresa.trial_fim)}</p>}
                      <p className="text-xs mt-1 opacity-80">
                        {expirado
                          ? 'Assine um plano abaixo para continuar usando o sistema.'
                          : 'Você tem acesso ao plano Básico durante o trial. Assine abaixo para habilitar a cobrança mensal automática após o período.'}
                      </p>
                    </div>
                  </div>
                );
              })()}
              {empresa?.plano_status !== 'trial' && (
                <p className="mt-4 text-xs text-slate-500 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                  Assinatura ativa. A cobrança é feita automaticamente todo mês via cartão de crédito.
                </p>
              )}
            </>
          ) : (
            <p className="mt-4 text-xs text-red-600 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              Assinatura {STATUS_LABEL[empresa?.plano_status] || 'inativa'}. Assine um plano para reativar.
            </p>
          )}
        </CardContent>
      </Card>

      <h3 className="text-sm font-semibold text-slate-600 mb-3">Escolha um plano</h3>
      <div className="grid md:grid-cols-3 gap-4">
        {PLANOS.map((p) => {
          const isCurrent = empresa?.plano === p.id && ativa;
          return (
            <Card key={p.id} className={isCurrent ? 'border-green-400 ring-1 ring-green-300' : ''}>
              <CardContent className="p-5 flex flex-col">
                <h4 className="font-bold text-slate-800">{p.nome}</h4>
                <p className="text-2xl font-bold text-slate-800 mt-1">{formatCurrency(p.valor)}<span className="text-sm font-normal text-slate-400">/mês</span></p>
                <p className="text-sm text-slate-500 mt-2 flex-1">{p.descricao}</p>
                {isCurrent ? (
                  <Badge className="mt-4 self-start bg-green-100 text-green-700">Plano atual</Badge>
                ) : (
                  <Button className="mt-4 bg-[#E07B39] hover:bg-[#c96a2e]" disabled={assinando === p.id} onClick={() => assinar(p.id)}>
                    {assinando === p.id ? <><Loader2 className="w-4 h-4 mr-1 animate-spin" /> Gerando...</> : <><CreditCard className="w-4 h-4 mr-1" /> Assinar</>}
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <p className="text-xs text-slate-400 mt-6">
        A cobrança é recorrente e automática via Stripe. Você pode cancelar a qualquer momento entrando em contato com o suporte.
      </p>
    </div>
  );
}