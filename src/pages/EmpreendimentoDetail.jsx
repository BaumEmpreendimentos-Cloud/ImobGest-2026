import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Plus, Pencil, Trash2, Building2, Boxes, Wallet } from 'lucide-react';
import { formatCurrency, formatDate, statusColors, statusLabels } from '@/lib/format';
import MetricCard from '@/components/empreendimentos/MetricCard';
import EditarEmpreendimentoDialog from '@/components/empreendimentos/EditarEmpreendimentoDialog';
import DuplicarEmpreendimentoDialog from '@/components/empreendimentos/DuplicarEmpreendimentoDialog';
import { Copy } from 'lucide-react';

const emptyBloco = { nome: '', tipo: 'torre', andares: '', unidades_por_andar: '' };

export default function EmpreendimentoDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [emp, setEmp] = useState(null);
  const [blocos, setBlocos] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [lancamentos, setLancamentos] = useState([]);
  const [contratos, setContratos] = useState([]);
  const [parcelas, setParcelas] = useState([]);
  const [tab, setTab] = useState('overview');
  const [blocoDialog, setBlocoDialog] = useState(false);
  const [editingBloco, setEditingBloco] = useState(null);
  const [blocoForm, setBlocoForm] = useState(emptyBloco);
  const [savingBloco, setSavingBloco] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [dupDialogOpen, setDupDialogOpen] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [empData, blocosData, unidadesData, lansData, contratosData, parcelasData] = await Promise.all([
        base44.entities.Empreendimento.get(id),
        base44.entities.Bloco.filter({ empreendimento_id: id }, '-created_date', 100),
        base44.entities.Unidade.filter({ empreendimento_id: id }, '-created_date', 300),
        base44.entities.LancamentoFinanceiro.filter({ empreendimento_id: id }, '-created_date', 5000),
        base44.entities.Contrato.filter({ empreendimento_id: id }, '-created_date', 500),
        base44.entities.Parcela.filter({ empreendimento_id: id }, '-created_date', 3000),
      ]);
      setEmp(empData);
      setBlocos(blocosData);
      setUnidades(unidadesData);
      setLancamentos(lansData);
      setContratos(contratosData);
      setParcelas(parcelasData);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [id]);

  const openBlocoCreate = () => { setBlocoForm(emptyBloco); setEditingBloco(null); setBlocoDialog(true); };
  const openBlocoEdit = (b) => { setBlocoForm({ nome: b.nome, tipo: b.tipo, andares: b.andares || '', unidades_por_andar: b.unidades_por_andar || '' }); setEditingBloco(b); setBlocoDialog(true); };

  const loadBlocos = async () => {
    try {
      const data = await base44.entities.Bloco.filter({ empreendimento_id: id }, '-created_date', 100);
      setBlocos(data);
    } catch (e) { console.error(e); }
  };

  const saveBloco = async () => {
    if (!blocoForm.nome.trim()) { alert('Informe o nome do bloco.'); return; }
    setSavingBloco(true);
    try {
      const payload = {
        nome: blocoForm.nome.trim(),
        tipo: blocoForm.tipo,
        empresa_id: emp?.empresa_id || undefined,
        empreendimento_id: id,
        andares: Number(blocoForm.andares) || 0,
        unidades_por_andar: Number(blocoForm.unidades_por_andar) || 0,
      };
      if (editingBloco) await base44.entities.Bloco.update(editingBloco.id, payload);
      else await base44.entities.Bloco.create(payload);
      setBlocoDialog(false);
      await loadBlocos();
    } catch (e) {
      console.error(e);
      alert('Não foi possível salvar o bloco: ' + (e?.message || e));
    }
    setSavingBloco(false);
  };

  const deleteBloco = async (bid) => {
    if (!confirm('Excluir este bloco?')) return;
    await base44.entities.Bloco.delete(bid);
    loadData();
  };

  const handleDeleteEmp = async () => {
    if (!confirm('ATENÇÃO: Excluir este projeto removerá permanentemente TODOS os dados relacionados — blocos, unidades, lançamentos financeiros (receitas e despesas), contratos, parcelas, itens de nota e orçamentos. Esta ação NÃO pode ser desfeita. Deseja continuar?')) return;
    if (!confirm('Última confirmação: tem certeza de que deseja excluir este projeto e todos os seus lançamentos do banco de dados?')) return;
    try {
      await Promise.all([
        base44.entities.LancamentoFinanceiro.deleteMany({ empreendimento_id: id }),
        base44.entities.Parcela.deleteMany({ empreendimento_id: id }),
        base44.entities.ItemNota.deleteMany({ empreendimento_id: id }),
        base44.entities.OrcamentoInsumo.deleteMany({ empreendimento_id: id }),
        base44.entities.OrcamentoEtapa.deleteMany({ empreendimento_id: id }),
      ]);
      const [contratosData] = await Promise.all([
        base44.entities.Contrato.filter({ empreendimento_id: id }, '-created_date', 500),
      ]);
      await Promise.all(contratosData.map(c => base44.entities.Contrato.delete(c.id)));
      await Promise.all([
        base44.entities.Unidade.deleteMany({ empreendimento_id: id }),
        base44.entities.Bloco.deleteMany({ empreendimento_id: id }),
      ]);
      await base44.entities.Empreendimento.delete(id);
      navigate('/empreendimentos');
    } catch (e) {
      console.error(e);
      alert('Erro ao excluir projeto: ' + (e.message || e));
    }
  };

  const contratosValidos = contratos.filter(c => c.status !== 'rescindido');
  const vgvPotencial = unidades.reduce((s, u) => s + (u.valor_tabela || 0), 0);
  const vendido = contratosValidos.reduce((s, c) => s + (c.valor_total || 0), 0);
  const aVender = vgvPotencial - vendido;
  const saldoRestanteContratos = contratosValidos.reduce((s, c) => s + (c.saldo_restante || 0), 0);
  const totalDevolvidoRescisao = contratos.filter(c => c.status === 'rescindido').reduce((s, c) => s + (c.valor_devolvido || 0), 0);
  const receitasVendas = parcelas.filter(p => p.status === 'paga').reduce((s, p) => s + (p.valor_pago || p.valor_atualizado || p.valor_original || 0), 0) - totalDevolvidoRescisao;
  const valorAReceber = parcelas.filter(p => p.status !== 'paga').reduce((s, p) => s + (p.valor_atualizado || p.valor_original || 0), 0) + saldoRestanteContratos;
  const receitasLancamentos = lancamentos.filter(l => l.tipo === 'receita').reduce((s, l) => s + (l.valor || 0), 0);
  const receitas = receitasLancamentos + receitasVendas;
  const despesas = lancamentos.filter(l => l.tipo === 'despesa').reduce((s, l) => s + (l.valor || 0), 0);
  const saldo = receitas - despesas;
  const pct = (val) => vgvPotencial > 0 ? ((val / vgvPotencial) * 100).toFixed(1) + '%' : '0%';

  const unidsDisponiveis = unidades.filter(u => u.status === 'disponivel').length;
  const unidsReservadas = unidades.filter(u => u.status === 'reservado').length;
  const unidsVendidas = unidades.filter(u => u.status === 'vendido').length;

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;
  if (!emp) return <div className="p-8 text-center text-slate-400">Projeto não encontrado. <Link to="/empreendimentos" className="text-[#E07B39]">Voltar</Link></div>;

  const tabs = [
    { id: 'overview', label: 'Visão Geral' },
    { id: 'dados', label: 'Dados do Projeto' },
    { id: 'blocos', label: `Blocos (${blocos.length})` },
    { id: 'unidades', label: `Unidades (${unidades.length})` },
    { id: 'financeiro', label: 'Financeiro' },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <Link to="/empreendimentos" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-[#E07B39] mb-4">
        <ArrowLeft className="w-4 h-4" /> Projetos
      </Link>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{emp.nome}</h1>
          <p className="text-slate-500 text-sm mt-1">{emp.cidade} / {emp.estado} — {statusLabels[emp.tipo]}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-xs px-3 py-1 rounded-full border font-medium ${statusColors[emp.status]}`}>{statusLabels[emp.status]}</span>
          <Button variant="outline" size="sm" onClick={() => setDupDialogOpen(true)}><Copy className="w-3.5 h-3.5 mr-1" /> Clonar Projeto</Button>
          <Button variant="outline" size="sm" onClick={() => setEditDialogOpen(true)}><Pencil className="w-3.5 h-3.5 mr-1" /> Editar</Button>
          <Button variant="outline" size="sm" className="text-red-600 border-red-200 hover:bg-red-50" onClick={handleDeleteEmp}><Trash2 className="w-3.5 h-3.5" /></Button>
        </div>
      </div>

      <div className="flex gap-1 border-b border-slate-200 mb-6 overflow-x-auto">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${tab === t.id ? 'border-[#E07B39] text-[#E07B39]' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <MetricCard label="VGV Potencial" value={vgvPotencial} />
          <MetricCard label="Vendido" value={vendido} percentage={pct(vendido)} valueColor="text-blue-600" />
          <MetricCard label="A Vender" value={aVender} percentage={pct(aVender)} valueColor="text-orange-600" />
          <MetricCard label="Valores Recebidos" value={receitasVendas} percentage={pct(receitasVendas)} valueColor="text-green-600" />
          <MetricCard label="Valor a Receber" value={valorAReceber} percentage={pct(valorAReceber)} valueColor="text-yellow-600" />
          <MetricCard label="Orçamento da Obra" value={emp.orcamento_total_obra} />
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <p className="text-xs text-slate-400 mb-2">Estoque de Unidades</p>
            <div className="flex gap-3 text-sm">
              <span className="text-green-600 font-medium">{unidsDisponiveis} disp.</span>
              <span className="text-yellow-600 font-medium">{unidsReservadas} res.</span>
              <span className="text-red-600 font-medium">{unidsVendidas} vend.</span>
            </div>
          </div>
          {emp.descricao && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 md:col-span-2">
              <p className="text-xs text-slate-400 mb-1">Descrição</p>
              <p className="text-sm text-slate-600">{emp.descricao}</p>
            </div>
          )}
        </div>
      )}

      {tab === 'dados' && (
        <div className="space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Dados Gerais</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div><p className="text-xs text-slate-400">Tipo</p><p className="text-slate-700">{statusLabels[emp.tipo]}</p></div>
              <div><p className="text-xs text-slate-400">Status</p><p className="text-slate-700">{statusLabels[emp.status]}</p></div>
              <div><p className="text-xs text-slate-400">Projeto Ativo</p><p className="text-slate-700">{emp.ativo !== false ? 'Sim' : 'Não'}</p></div>
              {emp.descricao && <div className="col-span-2 md:col-span-3"><p className="text-xs text-slate-400">Descrição</p><p className="text-slate-700">{emp.descricao}</p></div>}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Endereço</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div className="col-span-2 md:col-span-3"><p className="text-xs text-slate-400">Endereço</p><p className="text-slate-700">{emp.endereco || '—'}</p></div>
              <div><p className="text-xs text-slate-400">Cidade</p><p className="text-slate-700">{emp.cidade || '—'}</p></div>
              <div><p className="text-xs text-slate-400">Estado</p><p className="text-slate-700">{emp.estado || '—'}</p></div>
              <div><p className="text-xs text-slate-400">CEP</p><p className="text-slate-700">{emp.cep || '—'}</p></div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Custos e Metragens</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div><p className="text-xs text-slate-400">Custo Previsto por m²</p><p className="text-slate-700">{formatCurrency(emp.custo_m2)}</p></div>
              <div><p className="text-xs text-slate-400">Custo Mão de Obra por m²</p><p className="text-slate-700">{formatCurrency(emp.custo_mao_obra_m2)}</p></div>
              <div><p className="text-xs text-slate-400">Metragem a Construir</p><p className="text-slate-700">{emp.metragem_construir || 0} m²</p></div>
              <div><p className="text-xs text-slate-400">Orçamento Total da Obra</p><p className="text-slate-700 font-medium">{formatCurrency(emp.orcamento_total_obra)}</p></div>
              <div><p className="text-xs text-slate-400">Alíquota Imposto s/ Vendas</p><p className="text-slate-700">{emp.aliquota_imposto_vendas ? emp.aliquota_imposto_vendas + '%' : '—'}</p></div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Prazos e Datas</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div><p className="text-xs text-slate-400">Data de Compra do Terreno</p><p className="text-slate-700">{formatDate(emp.data_compra_terreno)}</p></div>
              <div><p className="text-xs text-slate-400">Data de Início</p><p className="text-slate-700">{formatDate(emp.data_inicio)}</p></div>
              <div><p className="text-xs text-slate-400">Previsão de Entrega</p><p className="text-slate-700">{formatDate(emp.data_prevista_entrega)}</p></div>
              <div><p className="text-xs text-slate-400">Prazo da Obra</p><p className="text-slate-700">{emp.prazo_obra_meses || 0} meses</p></div>
              <div><p className="text-xs text-slate-400">Prazo p/ Vendas pós-Obra</p><p className="text-slate-700">{emp.prazo_vendas_meses || 0} meses</p></div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Unidades</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div><p className="text-xs text-slate-400">Número de Unidades Previsto</p><p className="text-slate-700">{emp.num_unidades || 0}</p></div>
              <div><p className="text-xs text-slate-400">Unidades Cadastradas</p><p className="text-slate-700">{unidades.length}</p></div>
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={() => setEditDialogOpen(true)} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white"><Pencil className="w-4 h-4 mr-1" /> Editar Dados</Button>
          </div>
        </div>
      )}

      {tab === 'blocos' && (
        <div>
          <div className="flex justify-end mb-4">
            <Button onClick={openBlocoCreate} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white"><Plus className="w-4 h-4 mr-1" /> Novo Bloco</Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {blocos.map(b => {
              const count = unidades.filter(u => u.bloco_id === b.id).length;
              return (
                <div key={b.id} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-700">{b.nome}</p>
                    <p className="text-xs text-slate-400">{statusLabels[b.tipo]} — {count} unidades</p>
                  </div>
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openBlocoEdit(b)}><Pencil className="w-3.5 h-3.5 text-slate-500" /></Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => deleteBloco(b.id)}><Trash2 className="w-3.5 h-3.5 text-red-400" /></Button>
                  </div>
                </div>
              );
            })}
            {blocos.length === 0 && <p className="text-slate-400 text-sm col-span-3 text-center py-8">Nenhum bloco cadastrado.</p>}
          </div>

          <Dialog open={blocoDialog} onOpenChange={setBlocoDialog}>
            <DialogContent className="max-w-md">
              <DialogHeader><DialogTitle>{editingBloco ? 'Editar Bloco' : 'Novo Bloco'}</DialogTitle></DialogHeader>
              <div className="grid grid-cols-2 gap-4 py-2">
                <div className="col-span-2"><Label>Nome *</Label><Input value={blocoForm.nome} onChange={e => setBlocoForm(f => ({ ...f, nome: e.target.value }))} /></div>
                <div><Label>Tipo</Label>
                  <Select value={blocoForm.tipo} onValueChange={v => setBlocoForm(f => ({ ...f, tipo: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="torre">Torre</SelectItem><SelectItem value="bloco">Bloco</SelectItem><SelectItem value="quadra">Quadra</SelectItem></SelectContent>
                  </Select>
                </div>
                <div><Label>Andares</Label><Input type="number" value={blocoForm.andares} onChange={e => setBlocoForm(f => ({ ...f, andares: e.target.value }))} /></div>
                <div><Label>Unidades/Andar</Label><Input type="number" value={blocoForm.unidades_por_andar} onChange={e => setBlocoForm(f => ({ ...f, unidades_por_andar: e.target.value }))} /></div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setBlocoDialog(false)} disabled={savingBloco}>Cancelar</Button>
                <Button onClick={saveBloco} disabled={savingBloco} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">{savingBloco ? 'Salvando...' : 'Salvar'}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      )}

      {tab === 'unidades' && (
        <div>
          <div className="flex justify-between mb-4">
            <Button asChild variant="outline">
              <Link to={`/estoque?emp=${id}`}><Boxes className="w-4 h-4 mr-1" /> Gerenciar no Estoque</Link>
            </Button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {unidades.map(u => (
              <Link key={u.id} to="/estoque" className={`rounded-lg border-2 p-3 text-center hover:shadow-md transition-shadow ${u.status === 'disponivel' ? 'border-green-200 bg-green-50' : u.status === 'reservado' ? 'border-yellow-200 bg-yellow-50' : 'border-red-200 bg-red-50'}`}>
                <p className="text-sm font-bold text-slate-700">{u.numero}</p>
                <p className="text-[10px] text-slate-400">{u.andar || '—'}º andar</p>
                <p className={`text-[10px] font-medium mt-1 ${u.status === 'disponivel' ? 'text-green-600' : u.status === 'reservado' ? 'text-yellow-600' : 'text-red-600'}`}>{statusLabels[u.status]}</p>
              </Link>
            ))}
            {unidades.length === 0 && <p className="text-slate-400 text-sm col-span-full text-center py-8">Nenhuma unidade cadastrada.</p>}
          </div>
        </div>
      )}

      {tab === 'financeiro' && (
        <div>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-400">Receitas (Vendas: {formatCurrency(receitasVendas)})</p>
              <p className="text-lg font-bold text-green-600">{formatCurrency(receitas)}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-400">Despesas</p>
              <p className="text-lg font-bold text-red-600">{formatCurrency(despesas)}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-400">Saldo</p>
              <p className={`text-lg font-bold ${saldo >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(saldo)}</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr><th className="text-left px-4 py-2">Descrição</th><th className="text-left px-4 py-2">Tipo</th><th className="text-left px-4 py-2">Categoria</th><th className="text-right px-4 py-2">Valor</th><th className="text-center px-4 py-2">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {lancamentos.map(l => (
                  <tr key={l.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2">{l.descricao}</td>
                    <td className="px-4 py-2"><span className={l.tipo === 'receita' ? 'text-green-600' : 'text-red-600'}>{statusLabels[l.tipo]}</span></td>
                    <td className="px-4 py-2 text-slate-500">{statusLabels[l.categoria]}</td>
                    <td className="px-4 py-2 text-right font-medium">{formatCurrency(l.valor)}</td>
                    <td className="px-4 py-2 text-center"><span className={`text-[10px] px-2 py-0.5 rounded-full border ${statusColors[l.status]}`}>{statusLabels[l.status]}</span></td>
                  </tr>
                ))}
                {lancamentos.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-slate-400">Nenhum lançamento.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <EditarEmpreendimentoDialog empreendimento={emp} open={editDialogOpen} onOpenChange={setEditDialogOpen} onSaved={loadData} />
      <DuplicarEmpreendimentoDialog
        open={dupDialogOpen}
        onOpenChange={setDupDialogOpen}
        empreendimento={emp}
        blocos={blocos}
        unidades={unidades}
        onDone={(newId) => navigate(`/empreendimentos/${newId}`)}
      />
    </div>
  );
}