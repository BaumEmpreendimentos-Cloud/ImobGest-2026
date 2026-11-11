import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Pencil, ScrollText, FileCheck, Receipt, PenLine, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import MoneyInput from '@/components/ui/money-input';
import ReforcosSection from '@/components/propostas/ReforcosSection';
import RescisaoDialog from '@/components/contratos/RescisaoDialog';
import CompradorQuickDialog from '@/components/compradores/CompradorQuickDialog';
import { formatCurrency, formatDate, statusColors, statusLabels } from '@/lib/format';
import { useAuth } from '@/lib/AuthContext';
import PrintButton from '@/components/PrintButton';
import vinculosCorretagem from '@/components/contratos/vinculosCorretagem';

const emptyForm = {
  numero_contrato: '', unidade_id: '', empreendimento_id: '', comprador_id: '', corretor_id: '',
  proposta_id: '', valor_total: '', valor_entrada: '', num_parcelas: '',
  valor_parcela: '', num_parcelas_2: '', valor_parcela_2: '',
  data_inicio_parcelas: '', data_inicio_parcelas_2: '',
  saldo_restante: '', indice_id: '', data_assinatura: '', data_base_atualizacao: '', data_entrega_prevista: '', carencia_meses: 0,
  comissao_tipo: 'percentual', comissao_percentual: '', comissao_valor: '',
  reforcos: [], status: 'aguardando_assinatura', observacoes: ''
};

function calcDataBaseAtualizacao(dataAssinatura) {
  if (!dataAssinatura) return '';
  const d = new Date(dataAssinatura + 'T00:00:00');
  if (isNaN(d)) return '';
  const base = new Date(d.getFullYear(), d.getMonth() + 2, 1);
  const day = base.getDay();
  if (day === 6) base.setDate(3);
  else if (day === 0) base.setDate(2);
  return base.toISOString().split('T')[0];
}

export default function Contratos() {
  const contentRef = useRef(null);
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [compradores, setCompradores] = useState([]);
  const [corretores, setCorretores] = useState([]);
  const [parcelas, setParcelas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [generatingParcels, setGeneratingParcels] = useState(null);
  const [rescisaoContrato, setRescisaoContrato] = useState(null);
  const [compradorDialogOpen, setCompradorDialogOpen] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [conts, unis, emps, comps, parcs] = await Promise.all([
        base44.entities.Contrato.list('-created_date', 200),
        base44.entities.Unidade.list('-created_date', 500),
        base44.entities.Empreendimento.list('-created_date', 100),
        base44.entities.Comprador.list('-created_date', 200),
        base44.entities.Parcela.list('-created_date', 500),
      ]);
      setItems(conts);
      setUnidades(unis);
      setEmpreendimentos(emps);
      setCompradores(comps);
      setParcelas(parcs);
      try {
        const forns = await base44.entities.Fornecedor.filter({ categoria_servico: 'corretagem' });
        setCorretores(forns);
      } catch (e) { console.error('Erro ao carregar corretores:', e); }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => { setForm({ ...emptyForm, data_assinatura: new Date().toISOString().split('T')[0] }); setEditing(null); setDialogOpen(true); };
  const openEdit = (item) => {
    setForm({ ...emptyForm, ...item, valor_total: item.valor_total || '', valor_entrada: item.valor_entrada || '', num_parcelas: item.num_parcelas || '', valor_parcela: item.valor_parcela || '', saldo_restante: item.saldo_restante || '', data_assinatura: item.data_assinatura?.split('T')[0] || '', data_base_atualizacao: item.data_base_atualizacao?.split('T')[0] || '', data_entrega_prevista: item.data_entrega_prevista?.split('T')[0] || '', reforcos: item.reforcos || [] });
    setEditing(item); setDialogOpen(true);
  };

  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!form.unidade_id || !form.comprador_id || !Number(form.valor_total)) {
      alert('Preencha os campos obrigatórios: Unidade, Comprador e Valor Total.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        valor_total: Number(form.valor_total) || 0,
        valor_entrada: Number(form.valor_entrada) || 0,
        num_parcelas: Number(form.num_parcelas) || 0,
        carencia_meses: Number(form.carencia_meses) || 0,
        valor_parcela: Number(form.valor_parcela) || 0,
        num_parcelas_2: Number(form.num_parcelas_2) || 0,
        valor_parcela_2: Number(form.valor_parcela_2) || 0,
        comissao_percentual: Number(form.comissao_percentual) || 0,
        comissao_valor: Number(form.comissao_valor) || 0,
      };
      const uni = unidades.find(u => u.id === form.unidade_id);
      if (uni) {
        payload.empreendimento_id = uni.empreendimento_id;
      }
      payload.saldo_restante = (Number(form.valor_total) || 0) - (Number(form.valor_entrada) || 0) - (Number(form.num_parcelas) || 0) * (Number(form.valor_parcela) || 0) - (Number(form.num_parcelas_2) || 0) * (Number(form.valor_parcela_2) || 0) - (form.reforcos || []).reduce((s, r) => s + (Number(r.valor) || 0), 0);
      payload.comissao_calculada = form.comissao_tipo === 'valor'
        ? (Number(form.comissao_valor) || 0)
        : (Number(form.comissao_percentual) || 0) * (Number(form.valor_total) || 0) / 100;
      const corretor = corretores.find(u => u.id === form.corretor_id);
      payload.corretor_nome = corretor?.nome || '';
      if (corretor && !(payload.comissao_calculada > 0)) {
        alert('Informe o valor da comissão do corretor selecionado.');
        setSaving(false);
        return;
      }
      const descricaoComissao = (numero) => corretor?.nome
        ? `Comissão Corretor ${corretor.nome} - Contrato ${numero}`
        : `Comissão - Contrato ${numero}`;
      const dataComissao = (payload.data_assinatura || '').split('T')[0] || new Date().toISOString().split('T')[0];
      if (!user?.empresa_id) {
        alert('Seu usuário não está vinculado a uma empresa. Solicite ao gestor o vínculo antes de cadastrar.');
        setSaving(false);
        return;
      }
      const vinculos = payload.comissao_calculada > 0 ? await vinculosCorretagem(user.empresa_id) : {};
      const dadosComissao = {
        ...vinculos,
        ...(payload.corretor_id ? { fornecedor_id: payload.corretor_id } : {}),
      };
      if (editing) {
        await base44.entities.Contrato.update(editing.id, payload);
        if (payload.comissao_calculada > 0) {
          const existingComissao = await base44.entities.LancamentoFinanceiro.filter({
            contrato_id: editing.id, empresa_id: user.empresa_id, tipo: 'despesa',
            $or: [
              { descricao: { $regex: '^[Cc]omiss' } },
              { detalhamento_id: vinculos.detalhamento_id },
              { categoria: 'corretagem' },
            ],
          });
          if (existingComissao.length > 0) {
            await base44.entities.LancamentoFinanceiro.update(existingComissao[0].id, {
              ...dadosComissao,
              valor: payload.comissao_calculada, descricao: descricaoComissao(payload.numero_contrato),
              empreendimento_id: payload.empreendimento_id || existingComissao[0].empreendimento_id,
              data_vencimento: existingComissao[0].data_vencimento || dataComissao,
              data_prevista_pagamento: existingComissao[0].data_prevista_pagamento || dataComissao,
            });
          } else {
            await base44.entities.LancamentoFinanceiro.create({
              ...dadosComissao,
              tipo: 'despesa', descricao: descricaoComissao(payload.numero_contrato),
              valor: payload.comissao_calculada, empreendimento_id: payload.empreendimento_id,
              contrato_id: editing.id, status: 'pendente', empresa_id: user.empresa_id,
              data_vencimento: dataComissao, data_prevista_pagamento: dataComissao
            });
          }
        }
      } else {
        payload.empresa_id = user.empresa_id;
        const ano = new Date().getFullYear();
        const nums = items.map(c => { const m = (c.numero_contrato || '').match(/^(\d+)\./); return m ? parseInt(m[1], 10) : 0; });
        const nextSeq = (nums.length > 0 ? Math.max(...nums) : 0) + 1;
        payload.numero_contrato = `${String(nextSeq).padStart(5, '0')}.${ano}`;
        const novoContrato = await base44.entities.Contrato.create(payload);
        if (uni && uni.status !== 'vendido') {
          await base44.entities.Unidade.update(uni.id, { status: 'vendido' });
        }
        if (payload.comissao_calculada > 0) {
          await base44.entities.LancamentoFinanceiro.create({
            ...dadosComissao,
            tipo: 'despesa', descricao: descricaoComissao(payload.numero_contrato),
            valor: payload.comissao_calculada, empreendimento_id: payload.empreendimento_id,
            contrato_id: novoContrato.id, status: 'pendente', empresa_id: user.empresa_id,
            data_vencimento: dataComissao, data_prevista_pagamento: dataComissao
          });
        }
      }
      setDialogOpen(false);
      loadData();
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar contrato: ' + (e.message || 'Verifique os campos e tente novamente.'));
    }
    setSaving(false);
  };



  const generateParcels = async (contrato) => {
    setGeneratingParcels(contrato.id);
    const valorEntrada = contrato.valor_entrada || 0;
    const dataBase = new Date(contrato.data_assinatura || new Date());
    const carencia = contrato.carencia_meses || 0;
    const parcelas = [];

    // Conjunto 1
    const num1 = contrato.num_parcelas || 0;
    const val1 = Number(contrato.valor_parcela) || 0;
    const base1 = contrato.data_inicio_parcelas ? new Date(contrato.data_inicio_parcelas) : dataBase;
    if (num1 > 0 && val1 > 0) {
      for (let i = 1; i <= num1; i++) {
        const venc = new Date(base1);
        venc.setMonth(venc.getMonth() + (contrato.data_inicio_parcelas ? i : carencia + i));
        parcelas.push({
          contrato_id: contrato.id,
          empreendimento_id: contrato.empreendimento_id || '',
          comprador_id: contrato.comprador_id || '',
          numero_parcela: i,
          valor_original: Math.round(val1 * 100) / 100,
          valor_atualizado: Math.round(val1 * 100) / 100,
          indice_id: contrato.indice_id || '',
          mes_base_indice: base1.toISOString().slice(0, 7),
          data_vencimento: venc.toISOString().split('T')[0],
          status: 'pendente',
        });
      }
    }

    // Conjunto 2
    const num2 = contrato.num_parcelas_2 || 0;
    const val2 = Number(contrato.valor_parcela_2) || 0;
    const base2 = contrato.data_inicio_parcelas_2 ? new Date(contrato.data_inicio_parcelas_2) : dataBase;
    if (num2 > 0 && val2 > 0) {
      for (let i = 1; i <= num2; i++) {
        const venc = new Date(base2);
        venc.setMonth(venc.getMonth() + i);
        parcelas.push({
          contrato_id: contrato.id,
          empreendimento_id: contrato.empreendimento_id || '',
          comprador_id: contrato.comprador_id || '',
          numero_parcela: 200 + i,
          valor_original: Math.round(val2 * 100) / 100,
          valor_atualizado: Math.round(val2 * 100) / 100,
          indice_id: contrato.indice_id || '',
          mes_base_indice: base2.toISOString().slice(0, 7),
          data_vencimento: venc.toISOString().split('T')[0],
          status: 'pendente',
        });
      }
    }

    if (valorEntrada > 0) {
      parcelas.push({
        contrato_id: contrato.id,
        empreendimento_id: contrato.empreendimento_id || '',
        comprador_id: contrato.comprador_id || '',
        numero_parcela: 0,
        valor_original: valorEntrada,
        valor_atualizado: valorEntrada,
        data_vencimento: dataBase.toISOString().split('T')[0],
        status: 'pendente',
      });
    }
    if (contrato.reforcos && contrato.reforcos.length > 0) {
      contrato.reforcos.forEach((ref, idx) => {
        if (Number(ref.valor) > 0) {
          parcelas.push({
            contrato_id: contrato.id,
            empreendimento_id: contrato.empreendimento_id || '',
            comprador_id: contrato.comprador_id || '',
            numero_parcela: 900 + idx + 1,
            valor_original: Number(ref.valor),
            valor_atualizado: Number(ref.valor),
            indice_id: contrato.indice_id || '',
            mes_base_indice: dataBase.toISOString().slice(0, 7),
            data_vencimento: ref.data_pagamento || dataBase.toISOString().split('T')[0],
            status: 'pendente',
          });
        }
      });
    }
    if (parcelas.length === 0) {
      alert('Não há valores a lançar (sem parcelas mensais, entrada ou reforços).');
      setGeneratingParcels(null);
      return;
    }
    const parcelasWithEmpresa = parcelas.map(p => ({ ...p, empresa_id: user.empresa_id }));
    await base44.entities.Parcela.bulkCreate(parcelasWithEmpresa);
    await base44.entities.Evento.bulkCreate(parcelasWithEmpresa.map(p => ({
      titulo: `Vencimento Parcela ${p.numero_parcela === 0 ? 'Entrada' : (p.numero_parcela >= 900 ? 'Reforço #' + (p.numero_parcela - 900) : (p.numero_parcela >= 200 ? 'C2 #' + (p.numero_parcela - 200) : '#' + p.numero_parcela))}`,
      tipo: 'vencimento_parcela',
      data_hora: new Date(p.data_vencimento + 'T10:00:00').toISOString(),
      empreendimento_id: p.empreendimento_id,
      contrato_id: p.contrato_id,
      empresa_id: user.empresa_id,
      status: 'pendente',
      prioridade: 'alta',
    })));
    setGeneratingParcels(null);
    alert(`${parcelas.length} parcelas geradas com sucesso!`);
    loadData();
  };

  const confirmSignature = async (contrato) => {
    const today = new Date().toISOString().split('T')[0];
    await base44.entities.Contrato.update(contrato.id, {
      status: 'ativo',
      data_assinatura: contrato.data_assinatura || today,
    });
    const updated = { ...contrato, status: 'ativo', data_assinatura: contrato.data_assinatura || today };
    await generateParcels(updated);
  };

  const contractsComParcelas = new Set(parcelas.map(p => p.contrato_id));
  const uniLabel = (uid) => { const u = unidades.find(x => x.id === uid); return u ? `${u.numero} (${empreendimentos.find(e => e.id === u.empreendimento_id)?.nome || ''})` : '—'; };
  const compLabel = (cid) => compradores.find(c => c.id === cid)?.nome || '—';

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div ref={contentRef} className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Contratos</h1>
          <p className="text-slate-500 text-sm mt-1">Contratos de venda de unidades</p>
        </div>
        <div className="flex gap-2">
          <PrintButton contentRef={contentRef} title="Contratos" />
          <Button onClick={openCreate} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            <Plus className="w-4 h-4 mr-1" /> Novo Contrato
          </Button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <ScrollText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Nenhum contrato cadastrado.</p>
        </div>
      ) : (
        <div className="hidden md:block bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-2">Contrato</th>
                <th className="text-left px-4 py-2">Unidade</th>
                <th className="text-left px-4 py-2">Comprador</th>
                <th className="text-left px-4 py-2">Corretor</th>
                <th className="text-right px-4 py-2">Valor Total</th>
                <th className="text-right px-4 py-2">Parcelas</th>
                <th className="text-left px-4 py-2">Assinatura</th>
                <th className="text-center px-4 py-2">Status</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {items.map(c => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-medium text-slate-700">{c.numero_contrato}</td>
                  <td className="px-4 py-2 text-slate-500">{uniLabel(c.unidade_id)}</td>
                  <td className="px-4 py-2 text-slate-500">{compLabel(c.comprador_id)}</td>
                  <td className="px-4 py-2 text-slate-500">{c.corretor_nome || '—'}</td>
                  <td className="px-4 py-2 text-right font-medium">{formatCurrency(c.valor_total)}</td>
                  <td className="px-4 py-2 text-right text-slate-500">{c.num_parcelas || '—'}</td>
                  <td className="px-4 py-2 text-slate-500">{formatDate(c.data_assinatura)}</td>
                  <td className="px-4 py-2 text-center"><span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${statusColors[c.status]}`}>{statusLabels[c.status]}</span></td>
                  <td className="px-4 py-2">
                    <div className="flex gap-1 justify-end">
                      {c.status === 'aguardando_assinatura' ? (
                        <Button size="sm" variant="outline" className="h-7 text-xs border-amber-300 text-amber-700 hover:bg-amber-50" disabled={generatingParcels === c.id} onClick={() => confirmSignature(c)}>
                          {generatingParcels === c.id ? 'Confirmando...' : <><PenLine className="w-3 h-3 mr-1" /> Confirmar Assinatura</>}
                        </Button>
                      ) : c.status === 'rescindido' ? (
                        <Button size="sm" variant="outline" className="h-7 text-xs opacity-50 cursor-not-allowed" disabled title="Contrato rescindido">
                          <FileCheck className="w-3 h-3 mr-1 text-slate-300" /> Rescindido
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" className="h-7 text-xs" disabled={generatingParcels === c.id || contractsComParcelas.has(c.id)} onClick={() => generateParcels(c)}>
                          {generatingParcels === c.id ? 'Gerando...' : contractsComParcelas.has(c.id) ? <><FileCheck className="w-3 h-3 mr-1 text-green-500" /> Geradas</> : <><FileCheck className="w-3 h-3 mr-1" /> Parcelas</>}
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" className="h-7 text-xs text-[#E07B39]" asChild>
                        <Link to={`/contratos/${c.id}/extrato`}><Receipt className="w-3 h-3 mr-1" /> Extrato</Link>
                      </Button>
                      {c.status !== 'rescindido' && (
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setRescisaoContrato(c)} title="Rescindir contrato"><ShieldAlert className="w-3.5 h-3.5 text-red-500" /></Button>
                      )}
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(c)}><Pencil className="w-3 h-3 text-slate-500" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Mobile cards */}
      {items.length > 0 && (
        <div className="md:hidden space-y-3">
          {items.map(c => (
            <div key={c.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-800">{c.numero_contrato}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${statusColors[c.status]}`}>{statusLabels[c.status]}</span>
              </div>
              <div className="text-sm text-slate-600 space-y-0.5">
                <p><span className="text-slate-400">Unidade:</span> {uniLabel(c.unidade_id)}</p>
                <p><span className="text-slate-400">Comprador:</span> {compLabel(c.comprador_id)}</p>
                <p><span className="text-slate-400">Corretor:</span> {c.corretor_nome || '—'}</p>
                <p><span className="text-slate-400">Valor:</span> <span className="font-medium">{formatCurrency(c.valor_total)}</span> · {c.num_parcelas || '—'}x</p>
                <p><span className="text-slate-400">Assinatura:</span> {formatDate(c.data_assinatura)}</p>
              </div>
              <div className="flex flex-wrap gap-1 pt-1">
                {c.status === 'aguardando_assinatura' ? (
                  <Button size="sm" variant="outline" className="h-7 text-xs border-amber-300 text-amber-700 hover:bg-amber-50" disabled={generatingParcels === c.id} onClick={() => confirmSignature(c)}>
                    {generatingParcels === c.id ? 'Confirmando...' : <><PenLine className="w-3 h-3 mr-1" /> Assinar</>}
                  </Button>
                ) : c.status !== 'rescindido' && (
                  <Button size="sm" variant="outline" className="h-7 text-xs" disabled={generatingParcels === c.id || contractsComParcelas.has(c.id)} onClick={() => generateParcels(c)}>
                    {generatingParcels === c.id ? 'Gerando...' : contractsComParcelas.has(c.id) ? <><FileCheck className="w-3 h-3 mr-1 text-green-500" /> Geradas</> : <><FileCheck className="w-3 h-3 mr-1" /> Parcelas</>}
                  </Button>
                )}
                <Button size="sm" variant="ghost" className="h-7 text-xs text-[#E07B39]" asChild>
                  <Link to={`/contratos/${c.id}/extrato`}><Receipt className="w-3 h-3 mr-1" /> Extrato</Link>
                </Button>
                {c.status !== 'rescindido' && (
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setRescisaoContrato(c)} title="Rescindir contrato"><ShieldAlert className="w-3.5 h-3.5 text-red-500" /></Button>
                )}
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(c)} title="Editar"><Pencil className="w-3 h-3 text-slate-500" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'Editar Contrato' : 'Novo Contrato'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div><Label>Número do Contrato *</Label><Input value={editing ? form.numero_contrato : 'Gerado automaticamente (ex: 00001.2026)'} onChange={e => setForm(f => ({ ...f, numero_contrato: e.target.value }))} disabled={!editing} /></div>
            <div>
              <Label>Unidade *</Label>
              <Select value={form.unidade_id} onValueChange={v => setForm(f => ({ ...f, unidade_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                <SelectContent>{unidades.filter(u => u.status !== 'vendido' || u.id === form.unidade_id).map(u => <SelectItem key={u.id} value={u.id}>{u.numero} — {empreendimentos.find(e => e.id === u.empreendimento_id)?.nome || ''}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <div className="flex items-center justify-between">
                <Label>Comprador *</Label>
                <button type="button" onClick={() => setCompradorDialogOpen(true)} className="text-xs text-[#E07B39] hover:underline flex items-center gap-1 no-select">
                  <Plus className="w-3 h-3" /> Novo
                </button>
              </div>
              <Select value={form.comprador_id} onValueChange={v => setForm(f => ({ ...f, comprador_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                <SelectContent>{compradores.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Corretor da Venda</Label>
              <Select value={form.corretor_id || 'nenhum'} onValueChange={v => setForm(f => ({ ...f, corretor_id: v === 'nenhum' ? '' : v }))}>
                <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="nenhum">Sem corretor</SelectItem>
                  {[...corretores].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')).map(u => (
                    <SelectItem key={u.id} value={u.id}>{u.nome || u.email}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Valor Total *</Label><MoneyInput value={form.valor_total} onChange={v => setForm(f => ({ ...f, valor_total: v }))} /></div>
            <div><Label>Valor de Entrada</Label><MoneyInput value={form.valor_entrada} onChange={v => setForm(f => ({ ...f, valor_entrada: v }))} /></div>
            <div className="col-span-2 border-t border-slate-100 pt-3">
              <Label className="mb-2 block">Parcelas</Label>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-3 rounded-lg border border-slate-200 p-3">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Conjunto 1</p>
                  <div><Label className="text-xs text-slate-500">Nº de Parcelas</Label><Input type="number" value={form.num_parcelas} onChange={e => setForm(f => ({ ...f, num_parcelas: e.target.value }))} /></div>
                  <div><Label className="text-xs text-slate-500">Valor da Parcela</Label><MoneyInput value={form.valor_parcela} onChange={v => setForm(f => ({ ...f, valor_parcela: v }))} /></div>
                  <div><Label className="text-xs text-slate-500">Data de Início</Label><Input type="date" value={form.data_inicio_parcelas} onChange={e => setForm(f => ({ ...f, data_inicio_parcelas: e.target.value }))} /></div>
                </div>
                <div className="space-y-3 rounded-lg border border-slate-200 p-3">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Conjunto 2</p>
                  <div><Label className="text-xs text-slate-500">Nº de Parcelas</Label><Input type="number" value={form.num_parcelas_2} onChange={e => setForm(f => ({ ...f, num_parcelas_2: e.target.value }))} /></div>
                  <div><Label className="text-xs text-slate-500">Valor da Parcela</Label><MoneyInput value={form.valor_parcela_2} onChange={v => setForm(f => ({ ...f, valor_parcela_2: v }))} /></div>
                  <div><Label className="text-xs text-slate-500">Data de Início</Label><Input type="date" value={form.data_inicio_parcelas_2} onChange={e => setForm(f => ({ ...f, data_inicio_parcelas_2: e.target.value }))} /></div>
                </div>
              </div>
            </div>
            <ReforcosSection reforcos={form.reforcos || []} onChange={r => setForm(f => ({ ...f, reforcos: r }))} />
            <div><Label>Saldo Restante (pago/financiado)</Label><MoneyInput value={(Number(form.valor_total) || 0) - (Number(form.valor_entrada) || 0) - (Number(form.num_parcelas) || 0) * (Number(form.valor_parcela) || 0) - (Number(form.num_parcelas_2) || 0) * (Number(form.valor_parcela_2) || 0) - (form.reforcos || []).reduce((s, r) => s + (Number(r.valor) || 0), 0)} disabled /></div>
            <div>
              <Label>Índice de Atualização</Label>
              <Select value={form.indice_id} onValueChange={v => setForm(f => ({ ...f, indice_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="INCC">INCC</SelectItem>
                  <SelectItem value="IPCA">IPCA</SelectItem>
                  <SelectItem value="CDI">CDI</SelectItem>
                  <SelectItem value="IGP-M">IGP-M</SelectItem>
                  <SelectItem value="SELIC">SELIC</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Data Assinatura</Label><Input type="date" value={form.data_assinatura} onChange={e => setForm(f => ({ ...f, data_assinatura: e.target.value }))} /></div>
            <div>
              <Label>Início Atualização Monetária</Label>
              <Input type="date" value={form.data_base_atualizacao} onChange={e => setForm(f => ({ ...f, data_base_atualizacao: e.target.value }))} />
              <button type="button" onClick={() => setForm(f => ({ ...f, data_base_atualizacao: calcDataBaseAtualizacao(f.data_assinatura) }))} className="text-xs text-[#E07B39] hover:underline mt-1 no-select">Calcular automaticamente</button>
              <p className="text-[11px] text-slate-400 mt-0.5">1º dia útil do primeiro mês completo após a assinatura.</p>
            </div>
            <div><Label>Previsão de Entrega</Label><Input type="date" value={form.data_entrega_prevista} onChange={e => setForm(f => ({ ...f, data_entrega_prevista: e.target.value }))} /></div>
            <div><Label>Carência (meses)</Label><Input type="number" value={form.carencia_meses} onChange={e => setForm(f => ({ ...f, carencia_meses: e.target.value }))} /></div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="aguardando_assinatura">Aguardando Assinatura</SelectItem>
                  <SelectItem value="ativo">Ativo</SelectItem>
                  <SelectItem value="rescindido">Rescindido</SelectItem>
                  <SelectItem value="quitado">Quitado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 border-t border-slate-100 pt-3 mt-1">
              <Label className="mb-2 block">Comissão de Vendas</Label>
              <p className="text-[11px] text-slate-400 mb-2">Ao salvar, a comissão é lançada como despesa pendente em Financeiro, para ser confirmada quando for paga ao corretor.</p>
              <div className="grid grid-cols-3 gap-3 items-end">
                <div>
                  <Label className="text-xs text-slate-400">Tipo</Label>
                  <Select value={form.comissao_tipo || 'percentual'} onValueChange={v => setForm(f => ({ ...f, comissao_tipo: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentual">Percentual (%)</SelectItem>
                      <SelectItem value="valor">Valor (R$)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {form.comissao_tipo === 'valor' ? (
                  <div>
                    <Label className="text-xs text-slate-400">Valor da Comissão</Label>
                    <MoneyInput value={form.comissao_valor} onChange={v => setForm(f => ({ ...f, comissao_valor: v }))} />
                  </div>
                ) : (
                  <div>
                    <Label className="text-xs text-slate-400">Percentual (%)</Label>
                    <Input type="number" value={form.comissao_percentual} onChange={e => setForm(f => ({ ...f, comissao_percentual: e.target.value }))} placeholder="Ex: 5" />
                  </div>
                )}
                <div>
                  <Label className="text-xs text-slate-400">Comissão Calculada</Label>
                  <Input value={formatCurrency(
                    form.comissao_tipo === 'valor'
                      ? (Number(form.comissao_valor) || 0)
                      : (Number(form.comissao_percentual) || 0) * (Number(form.valor_total) || 0) / 100
                  )} disabled className="bg-slate-50 font-medium" />
                </div>
              </div>
            </div>
            <div className="col-span-2"><Label>Observações</Label><Textarea rows={2} value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={saving} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">{saving ? 'Salvando...' : 'Salvar'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <RescisaoDialog
        contrato={rescisaoContrato}
        open={!!rescisaoContrato}
        onOpenChange={(v) => !v && setRescisaoContrato(null)}
        onRescinded={loadData}
      />

      <CompradorQuickDialog
        open={compradorDialogOpen}
        onOpenChange={setCompradorDialogOpen}
        empresaId={user?.empresa_id}
        onSaved={(novo) => {
          setCompradores(prev => [novo, ...prev]);
          setForm(f => ({ ...f, comprador_id: novo.id }));
        }}
      />
    </div>
  );
}