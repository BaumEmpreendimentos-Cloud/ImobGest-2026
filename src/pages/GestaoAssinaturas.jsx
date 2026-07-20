import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem
} from '@/components/ui/select';
import {
  CreditCard, Loader2, Building2, CheckCircle2, AlertCircle, Clock, XCircle, DollarSign, Link2
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/format';

const PLANO_LABELS = {
  trial: 'Trial',
  basico: 'Básico',
  profissional: 'Profissional',
  enterprise: 'Enterprise',
  master: 'Master'
};

const STATUS_STYLE = {
  trial: 'bg-blue-100 text-blue-700',
  ativa: 'bg-green-100 text-green-700',
  atrasada: 'bg-red-100 text-red-700',
  cancelada: 'bg-slate-200 text-slate-600'
};
const STATUS_LABEL = {
  trial: 'Trial',
  ativa: 'Ativa',
  atrasada: 'Atrasada',
  cancelada: 'Cancelada'
};

function MetricCard({ icon: Icon, label, value, tone }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-600',
    green: 'bg-green-100 text-green-600',
    blue: 'bg-blue-100 text-blue-600',
    red: 'bg-red-100 text-red-600',
    gray: 'bg-slate-200 text-slate-500',
    orange: 'bg-orange-100 text-orange-600'
  };
  return (
    <Card>
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${tones[tone] || tones.slate}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <p className="text-xs text-slate-400">{label}</p>
          <p className="text-lg font-bold text-slate-800">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function GestaoAssinaturas() {
  const { user } = useAuth();
  const [empresas, setEmpresas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [busca, setBusca] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const data = await base44.entities.Empresa.list();
      setEmpresas(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const stats = useMemo(() => {
    const ativas = empresas.filter((e) => e.plano_status === 'ativa');
    const trials = empresas.filter((e) => e.plano_status === 'trial' || !e.plano_status);
    const atrasadas = empresas.filter((e) => e.plano_status === 'atrasada');
    const canceladas = empresas.filter((e) => e.plano_status === 'cancelada');
    const mrr = ativas.reduce((s, e) => s + (Number(e.valor_mensal) || 0), 0);
    const comStripe = empresas.filter((e) => !!e.stripe_subscription_id).length;
    return { total: empresas.length, ativas: ativas.length, trials: trials.length, atrasadas: atrasadas.length, canceladas: canceladas.length, mrr, comStripe };
  }, [empresas]);

  const filtradas = useMemo(() => {
    return empresas.filter((e) => {
      const matchStatus = filtroStatus === 'todos' || (e.plano_status || 'trial') === filtroStatus;
      const term = busca.trim().toLowerCase();
      const matchBusca = !term ||
        (e.nome || '').toLowerCase().includes(term) ||
        (e.cnpj || '').toLowerCase().includes(term) ||
        (e.email || '').toLowerCase().includes(term);
      return matchStatus && matchBusca;
    });
  }, [empresas, filtroStatus, busca]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-slate-300" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-lg bg-[#1B3A5C] flex items-center justify-center">
          <CreditCard className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Gestão de Assinaturas</h1>
          <p className="text-sm text-slate-500">Acompanhe o status das cobranças Stripe das empresas</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <MetricCard icon={Building2} label="Empresas" value={stats.total} tone="slate" />
        <MetricCard icon={CheckCircle2} label="Ativas" value={stats.ativas} tone="green" />
        <MetricCard icon={Clock} label="Em Trial" value={stats.trials} tone="blue" />
        <MetricCard icon={AlertCircle} label="Atrasadas" value={stats.atrasadas} tone="red" />
        <MetricCard icon={XCircle} label="Canceladas" value={stats.canceladas} tone="gray" />
        <MetricCard icon={DollarSign} label="MRR (ativas)" value={formatCurrency(stats.mrr)} tone="orange" />
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <Input
          placeholder="Buscar por nome, CNPJ ou e-mail..."
          value={busca}
          onChange={(ev) => setBusca(ev.target.value)}
          className="max-w-xs"
        />
        <Select value={filtroStatus} onValueChange={setFiltroStatus}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os status</SelectItem>
            <SelectItem value="ativa">Ativa</SelectItem>
            <SelectItem value="trial">Trial</SelectItem>
            <SelectItem value="atrasada">Atrasada</SelectItem>
            <SelectItem value="cancelada">Cancelada</SelectItem>
          </SelectContent>
        </Select>
        <div className="ml-auto flex items-center gap-2 text-sm text-slate-500">
          <Link2 className="w-4 h-4" />
          <span>{stats.comStripe} empresa(s) com assinatura Stripe vinculada</span>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        {filtradas.length === 0 ? (
          <div className="p-10 text-center text-slate-400">Nenhuma empresa encontrada.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Empresa</th>
                <th className="px-4 py-3 font-medium">Plano</th>
                <th className="px-4 py-3 font-medium">Status Assinatura</th>
                <th className="px-4 py-3 font-medium">Valor Mensal</th>
                <th className="px-4 py-3 font-medium">Próx. Cobrança</th>
                <th className="px-4 py-3 font-medium">Stripe</th>
                <th className="px-4 py-3 font-medium">Conta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtradas.map((e) => {
                const status = e.plano_status || 'trial';
                return (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{e.nome}</p>
                      <p className="text-xs text-slate-400">{e.cnpj || '-'}</p>
                    </td>
                    <td className="px-4 py-3"><Badge variant="outline">{PLANO_LABELS[e.plano] || e.plano || '-'}</Badge></td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_STYLE[status]}`}>
                        {STATUS_LABEL[status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{e.valor_mensal ? formatCurrency(e.valor_mensal) : '-'}</td>
                    <td className="px-4 py-3 text-slate-700">{e.proxima_cobranca ? formatDate(e.proxima_cobranca) : '-'}</td>
                    <td className="px-4 py-3">
                      {e.stripe_subscription_id ? (
                        <span className="inline-flex items-center gap-1 text-xs text-green-600 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Vinculado
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Não vinculado</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={e.ativo !== false ? 'success' : 'secondary'}>
                        {e.ativo !== false ? 'Ativa' : 'Inativa'}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}