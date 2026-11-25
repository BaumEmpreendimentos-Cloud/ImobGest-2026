import React, { useState, useEffect, useRef, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Pencil, Trash2, Wallet, ArrowUpCircle, ArrowDownCircle, FileText, UserPlus, AlertTriangle, FileUp, X, Columns3, FilterX, ArrowRightLeft, Download, ClipboardList, Receipt } from 'lucide-react';
import { formatCurrency, formatDate, statusColors, statusLabels } from '@/lib/format';
import NotaDetalheDialog from '@/components/notas/NotaDetalheDialog';
import FornecedorQuickDialog from '@/components/fornecedores/FornecedorQuickDialog';
import FaseObraQuickDialog from '@/components/fases/FaseObraQuickDialog';
import DetalhamentoQuickDialog from '@/components/fases/DetalhamentoQuickDialog';
import BaixaLancamentoDialog from '@/components/financeiro/BaixaLancamentoDialog';
import TransferenciaInsumosDialog from '@/components/financeiro/TransferenciaInsumosDialog';
import ImportarNotasDialog from '@/components/financeiro/ImportarNotasDialog';
import ItensLancamentoSection, { somaItens } from '@/components/financeiro/ItensLancamentoSection';
import MoneyInput from '@/components/ui/money-input';
import MonthPicker from '@/components/fluxoCaixa/MonthPicker';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { getEmpresaId } from '@/lib/empresaContext';
import { filterFasesByEmpresa } from '@/lib/faseFilter';
import PrintButton from '@/components/PrintButton';
import SearchableSelect from '@/components/orcamento/SearchableSelect';
import { exportLancamentosCSV } from '@/lib/exportLancamentos';
import { useToast } from '@/components/ui/use-toast';
import { ESTOQUE_ID, ESTOQUE_LABEL, ESTOQUE_OPTION } from '@/lib/estoqueConstants';


const CONTAS = { caixa: 'Caixa', banco: 'Banco', carteira: 'Carteira', outros: 'Outros' };

const COLS = [
  { key: 'descricao', label: 'Descrição' },
  { key: 'nota', label: 'Nota' },
  { key: 'fornecedor', label: 'Fornecedor' },
  { key: 'projeto', label: 'Projeto' },
  { key: 'categoria', label: 'Categoria' },
  { key: 'insumo', label: 'Insumo' },
  { key: 'etapa', label: 'Etapa da Obra' },
  { key: 'vencimento', label: 'Vencimento' },
  { key: 'valor', label: 'Valor' },
  { key: 'status', label: 'Status' },
];

const DEFAULT_CATS = [
  { nome: 'vendas', tipo: 'receita' }, { nome: 'obra', tipo: 'despesa' },
  { nome: 'material', tipo: 'despesa' }, { nome: 'servico', tipo: 'despesa' },
  { nome: 'mao_de_obra', tipo: 'despesa' }, { nome: 'administrativo', tipo: 'despesa' },
  { nome: 'marketing', tipo: 'despesa' }, { nome: 'impostos', tipo: 'despesa' },
  { nome: 'corretagem', tipo: 'despesa' }, { nome: 'outros', tipo: 'ambos' },
];

const emptyForm = {
  tipo: 'despesa', empreendimento_id: '', categoria: 'outros', descricao: '',
  valor: '', data_vencimento: '', data_pagamento: '', data_prevista_pagamento: '',
  recorrente: false, frequencia_recorrencia: 'mensal', recorrencia_fim: '',
  status: 'pendente', fornecedor_id: '', comprador_id: '', contrato_id: '',
  condicao_pagamento: 'a_vista', num_parcelas: '1', fase_obra_id: '', detalhamento_id: '',
  empresa_explicit: '', quantidade: '', valor_unitario: '', numero_nota: ''
};

export default function Financeiro() {
  const contentRef = useRef(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const [importNotasOpen, setImportNotasOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [compradores, setCompradores] = useState([]);
  const [fasesObra, setFasesObra] = useState([]);
  const [detalhamentos, setDetalhamentos] = useState([]);
  const [empresas, setEmpresas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [fornDialogOpen, setFornDialogOpen] = useState(false);
  const [faseDialogOpen, setFaseDialogOpen] = useState(false);
  const [detDialogOpen, setDetDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [itensExtra, setItensExtra] = useState([]);
  const [filterTipo, setFilterTipo] = useState('all');
  const [filterEmp, setFilterEmp] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterMes, setFilterMes] = useState('');
  const [filterForn, setFilterForn] = useState('all');
  const [filterFase, setFilterFase] = useState('all');
  const [filterCategoria, setFilterCategoria] = useState('all');
  const [filterInsumo, setFilterInsumo] = useState('all');
  const [hiddenCols, setHiddenCols] = useState({});
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [detalheNota, setDetalheNota] = useState({ open: false, numeroNota: null, fornecedorNome: '' });
  const [deleteConf, setDeleteConf] = useState({ open: false, item: null, linked: [], hasNota: false, hasParcelas: false, hasTransferencia: false });
  const [baixa, setBaixa] = useState({ open: false, lancamento: null });
  const [categorias, setCategorias] = useState([]);
  const [itensNota, setItensNota] = useState([]);
  const [transferOpen, setTransferOpen] = useState(false);


  const loadData = async (silent) => {
    if (!silent) setLoading(true);
    try {
      const [lans, emps, fors, comps, fases, dets, cats, empsLista, itensNf] = await Promise.all([
        base44.entities.LancamentoFinanceiro.list('-created_date', 5000),
        base44.entities.Empreendimento.list('-created_date', 100),
        base44.entities.Fornecedor.list('-created_date', 200),
        base44.entities.Comprador.list('-created_date', 200),
        base44.entities.FaseObra.filter({ ativa: true }),
        base44.entities.DetalhamentoFase.list('-created_date', 1000),
        base44.entities.CategoriaLancamento.list('ordem', 200),
        base44.entities.Empresa.list('-created_date', 200),
        base44.entities.ItemNota.list('-created_date', 5000),
      ]);
      setItems(lans);
      setEmpreendimentos([...emps].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
      setFornecedores([...fors].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
      setCompradores([...comps].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
      setFasesObra(filterFasesByEmpresa(fases).sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
      setDetalhamentos([...dets].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
      setCategorias(cats);
      setEmpresas(empsLista);
      setItensNota(itensNf);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  // Abre o diálogo de novo lançamento com projeto pré-selecionado via URL (?novo=1&projeto=estoque)
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    if (searchParams.get('novo') === '1') {
      const proj = searchParams.get('projeto') || '';
      setFilterEmp(proj);
      openCreate(proj);
      searchParams.delete('novo');
      searchParams.delete('projeto');
      setSearchParams(searchParams, { replace: true });
    }
  }, []);

  usePullToRefresh(() => loadData(true));

  // Cascata de filtros: Projeto > Mês > Tipo > Status > Categoria > Etapa > Insumo > Fornecedor
  useEffect(() => { setFilterCategoria('all'); setFilterInsumo('all'); setFilterFase('all'); setFilterForn('all'); }, [filterEmp]);
  useEffect(() => { setFilterCategoria('all'); setFilterInsumo('all'); setFilterFase('all'); setFilterForn('all'); }, [filterMes]);
  useEffect(() => { setFilterInsumo('all'); setFilterFase('all'); setFilterForn('all'); }, [filterCategoria]);
  useEffect(() => { setFilterInsumo('all'); setFilterForn('all'); }, [filterFase]);
  useEffect(() => { setFilterForn('all'); }, [filterInsumo]);
  useEffect(() => { setFilterForn('all'); }, [filterTipo]);
  useEffect(() => { setFilterForn('all'); }, [filterStatus]);

  const openCreate = (preEmpreendimentoId) => { setForm({ ...emptyForm, data_vencimento: preEmpreendimentoId || '', data_vencimento: new Date().toISOString().split('T')[0] }); setItensExtra([]); setEditing(null); setDialogOpen(true); };
  const openEdit = (item) => {
    setForm({ ...emptyForm, ...item, valor: item.valor || '', numero_nota: item.numero_nota || '', data_vencimento: item.data_vencimento?.split('T')[0] || '', data_pagamento: item.data_pagamento?.split('T')[0] || '', data_prevista_pagamento: item.data_prevista_pagamento?.split('T')[0] || '', conta_origem: item.conta_origem || 'caixa', recorrente: !!item.recorrente, frequencia_recorrencia: item.frequencia_recorrencia || 'mensal', recorrencia_fim: item.recorrencia_fim?.split('T')[0] || '', num_parcelas: String(item.parcela_total || '1'), detalhamento_id: item.detalhamento_id || '', empresa_explicit: item.empresa_id || '' });
    setItensExtra([]); setEditing(item); setDialogOpen(true);
  };

  const handleSave = async () => {
    // Soma dos itens quando o lançamento manual tem vários insumos
    const totalPrincipal = (form.detalhamento_id && Number(form.quantidade) && Number(form.valor_unitario))
      ? Math.round((Number(form.quantidade) * Number(form.valor_unitario)) * 100) / 100
      : 0;
    const valor = itensExtra.length
      ? Math.round((totalPrincipal + somaItens(itensExtra)) * 100) / 100
      : (Number(form.valor) || 0);
    const numeroNota = form.numero_nota?.trim()
      || (itensExtra.length ? `MAN-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${Math.floor(Math.random() * 900) + 100}` : undefined);
    const fase = fasesObra.find(fa => fa.id === form.fase_obra_id);
    const faseNome = fase ? `${fase.codigo} - ${fase.nome}` : undefined;
    const detalh = form.detalhamento_id ? detalhamentos.find(d => d.id === form.detalhamento_id) : null;
    const detalhNome = detalh ? detalh.nome : undefined;
    // Busca o usuário atual para usar a empresa correta (evita contexto em cache desatualizado)
    const me = await base44.auth.me().catch(() => null);
    const empresaId = me?.empresa_id || getEmpresaId() || form.empresa_explicit || null;
    if (!empresaId) {
      alert('Seu usuário não está vinculado a uma empresa. Solicite ao gestor o vínculo antes de cadastrar dados.');
      return;
    }
    if (!form.empreendimento_id) {
      alert('Selecione um projeto antes de salvar o lançamento.');
      return;
    }

    const base = {
      ...form,
      empresa_id: empresaId,
      valor,
      numero_nota: numeroNota || undefined,
      quantidade: form.quantidade ? Number(form.quantidade) : null,
      valor_unitario: form.valor_unitario ? Number(form.valor_unitario) : null,
      status: form.data_pagamento ? 'pago' : 'pendente',
      fase_obra_id: form.fase_obra_id || undefined,
      fase_obra_nome: faseNome,
      detalhamento_id: form.detalhamento_id || undefined,
      detalhamento_nome: detalhNome,
      data_prevista_pagamento: form.data_prevista_pagamento || undefined,
      recorrencia_fim: form.recorrencia_fim || undefined,
      recorrente: !!form.recorrente,
    };
    delete base.num_parcelas;

    // Atualiza a lista de materiais com o último valor unitário lançado (categoria material).
    const atualizarMaterial = async () => {
      if (form.categoria !== 'material' || !form.detalhamento_id) return;
      const detalh = detalhamentos.find(d => d.id === form.detalhamento_id);
      if (!detalh) return;
      const valorUnit = Number(form.valor_unitario) || 0;
      if (!valorUnit) return;
      const dataRef = form.data_pagamento || form.data_vencimento || new Date().toISOString().split('T')[0];
      const forn = fornecedores.find(f => f.id === form.fornecedor_id);
      const fase = fasesObra.find(f => f.id === form.fase_obra_id);
      const matData = {
        empresa_id: empresaId,
        nome: detalh.nome,
        detalhamento_id: detalh.id,
        detalhamento_nome: detalh.nome,
        fase_obra_id: form.fase_obra_id || undefined,
        fase_obra_nome: fase?.nome,
        valor_unitario_ultima_compra: valorUnit,
        ultima_data_compra: dataRef,
        ultimo_fornecedor_id: form.fornecedor_id || undefined,
        ultimo_fornecedor_nome: forn?.nome,
      };
      try {
        const existing = await base44.entities.Material.filter({ detalhamento_id: detalh.id, empresa_id: empresaId });
        let materialId;
        if (existing && existing.length) {
          await base44.entities.Material.update(existing[0].id, matData);
          materialId = existing[0].id;
        } else {
          const created = await base44.entities.Material.create(matData);
          materialId = created?.id;
        }
        // Registra no histórico de preços
        if (materialId) {
          await base44.entities.HistoricoPrecoMaterial.create({
            empresa_id: empresaId,
            material_id: materialId,
            material_nome: detalh.nome,
            detalhamento_id: detalh.id,
            detalhamento_nome: detalh.nome,
            fase_obra_id: form.fase_obra_id || undefined,
            fase_obra_nome: fase?.nome,
            data_registro: dataRef,
            valor_unitario: valorUnit,
            quantidade: Number(form.quantidade) || 0,
            fornecedor_id: form.fornecedor_id || undefined,
            fornecedor_nome: forn?.nome,
            origem: 'manual',
          });
        }
      } catch (err) {
        console.error('Erro ao atualizar material:', err);
      }
    };

    // Detalhamento do lançamento manual (vários insumos) — mesmas regras da importação de NF-e
    const montarItensNota = (lancamentoId) => {
      if (!lancamentoId || !numeroNota) return [];
      const forn = fornecedores.find(f => f.id === form.fornecedor_id);
      const rows = [];
      const push = (detId, qtd, unit) => {
        const det = detalhamentos.find(d => d.id === detId);
        if (!det || (!Number(qtd) && !Number(unit))) return;
        const fase = fasesObra.find(f => f.id === det.fase_obra_id);
        rows.push({
          lancamento_id: lancamentoId,
          empresa_id: empresaId || undefined,
          empreendimento_id: form.empreendimento_id,
          numero_nota: numeroNota,
          fornecedor_id: form.fornecedor_id || undefined,
          fornecedor_nome: forn?.nome,
          item_descricao: det.nome,
          quantidade: Number(qtd) || 0,
          valor_unitario: Number(unit) || 0,
          valor_total: Math.round(((Number(qtd) || 0) * (Number(unit) || 0)) * 100) / 100,
          fase_obra_id: fase?.id || form.fase_obra_id || undefined,
          fase_obra_nome: fase ? `${fase.codigo} - ${fase.nome}` : faseNome,
          detalhamento_id: det.id,
          detalhamento_nome: det.nome,
          data_emissao: form.data_vencimento || undefined,
        });
      };
      if (form.detalhamento_id) push(form.detalhamento_id, form.quantidade, form.valor_unitario);
      itensExtra.forEach(it => push(it.detalhamento_id, it.quantidade, it.valor_unitario));
      return rows;
    };

    const salvarItensNota = async (lancamentoId) => {
      const rows = montarItensNota(lancamentoId);
      if (!rows.length) return;
      try {
        await base44.entities.ItemNota.bulkCreate(rows);
      } catch (e) {
        console.error('Erro ao salvar itens do lançamento:', e);
      }
    };

    if (editing) {
      await base44.entities.LancamentoFinanceiro.update(editing.id, base);
      setDialogOpen(false);
      loadData();
      return;
    }

    // ----- Criação com UI otimista (atualização instantânea + rollback em erro) -----
    if (form.condicao_pagamento === 'parcelado' && Number(form.num_parcelas) > 1) {
      const numParc = Number(form.num_parcelas);
      const valorParcela = Math.round((valor / numParc) * 100) / 100;
      const baseDate = form.data_vencimento ? new Date(form.data_vencimento + 'T00:00:00') : new Date();

      const lancamentos = [];
      for (let i = 0; i < numParc; i++) {
        const venc = new Date(baseDate);
        venc.setMonth(venc.getMonth() + i);
        lancamentos.push({
          ...base,
          valor: valorParcela,
          data_vencimento: venc.toISOString().split('T')[0],
          data_pagamento: i === 0 ? (form.data_pagamento || undefined) : undefined,
          condicao_pagamento: 'parcelado',
          parcela_numero: i + 1,
          parcela_total: numParc,
        });
      }
      const tempIds = lancamentos.map((_, i) => `temp_${Date.now()}_${i}`);
      const optimistic = lancamentos.map((l, i) => ({ ...l, id: tempIds[i], created_date: new Date().toISOString() }));
      setItems(prev => [...optimistic, ...prev]);
      setDialogOpen(false);
      try {
        const created = await base44.entities.LancamentoFinanceiro.bulkCreate(lancamentos);
        setItems(prev => {
          const without = prev.filter(x => !tempIds.includes(x.id));
          const real = Array.isArray(created) && created.length
            ? created
            : optimistic.map((o, i) => ({ ...o, id: tempIds[i] }));
          return [...real, ...without];
        });
        salvarItensNota(Array.isArray(created) && created.length ? created[0].id : null);
        atualizarMaterial();
      } catch (e) {
        setItems(prev => prev.filter(x => !tempIds.includes(x.id)));
        alert('Erro ao criar lançamentos.');
      }
    } else if (form.recorrente && form.recorrencia_fim) {
      // ----- Lançamento recorrente: gera um registro por recorrência até a data final -----
      const baseDate = form.data_vencimento ? new Date(form.data_vencimento + 'T00:00:00') : new Date();
      const fimDate = new Date(form.recorrencia_fim + 'T00:00:00');
      const freq = form.frequencia_recorrencia || 'mensal';

      const incrementar = (d) => {
        const r = new Date(d);
        if (freq === 'mensal') r.setMonth(r.getMonth() + 1);
        else if (freq === 'quinzenal') r.setDate(r.getDate() + 15);
        else if (freq === 'semanal') r.setDate(r.getDate() + 7);
        else if (freq === 'anual') r.setFullYear(r.getFullYear() + 1);
        return r;
      };

      const lancamentos = [];
      let venc = new Date(baseDate);
      let i = 0;
      while (venc <= fimDate) {
        lancamentos.push({
          ...base,
          data_vencimento: venc.toISOString().split('T')[0],
          data_pagamento: i === 0 ? (form.data_pagamento || undefined) : undefined,
          condicao_pagamento: 'a_vista',
          parcela_numero: i + 1,
          parcela_total: undefined,
          recorrente: true,
          frequencia_recorrencia: freq,
        });
        venc = incrementar(venc);
        i++;
        if (i > 600) break; // trava de segurança
      }

      const tempIds = lancamentos.map((_, idx) => `temp_${Date.now()}_${idx}`);
      const optimistic = lancamentos.map((l, idx) => ({ ...l, id: tempIds[idx], created_date: new Date().toISOString() }));
      setItems(prev => [...optimistic, ...prev]);
      setDialogOpen(false);
      try {
        const created = await base44.entities.LancamentoFinanceiro.bulkCreate(lancamentos);
        setItems(prev => {
          const without = prev.filter(x => !tempIds.includes(x.id));
          const real = Array.isArray(created) && created.length
            ? created
            : optimistic.map((o, idx) => ({ ...o, id: tempIds[idx] }));
          return [...real, ...without];
        });
        salvarItensNota(Array.isArray(created) && created.length ? created[0].id : null);
        atualizarMaterial();
      } catch (e) {
        setItems(prev => prev.filter(x => !tempIds.includes(x.id)));
        alert('Erro ao criar lançamentos recorrentes.');
      }
    } else {
      const payload = { ...base, condicao_pagamento: 'a_vista', parcela_numero: 1, parcela_total: 1 };
      const tempId = `temp_${Date.now()}`;
      const optimistic = { ...payload, id: tempId, created_date: new Date().toISOString() };
      setItems(prev => [optimistic, ...prev]);
      setDialogOpen(false);
      try {
        const created = await base44.entities.LancamentoFinanceiro.create(payload);
        setItems(prev => prev.map(x => x.id === tempId ? (created || optimistic) : x));
        salvarItensNota(created?.id);
        atualizarMaterial();
      } catch (e) {
        setItems(prev => prev.filter(x => x.id !== tempId));
        alert('Erro ao criar lançamento.');
      }
    }
  };

  const handleFornSaved = (novoForn) => {
    setFornecedores(prev => [...prev, novoForn]);
    setForm(f => ({ ...f, fornecedor_id: novoForn.id }));
  };

  const handleFaseSaved = (novaFase) => {
    setFasesObra(prev => [...prev, novaFase].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
    setForm(f => ({ ...f, fase_obra_id: novaFase.id, detalhamento_id: '', categoria: novaFase.categoria || 'outros' }));
  };

  const handleDetSaved = (novoDet) => {
    setDetalhamentos(prev => [...prev, novoDet].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
    setForm(f => ({ ...f, detalhamento_id: novoDet.id }));
  };

  const handleDelete = (item) => {
    let linked = [];
    let hasNota = false;
    let hasParcelas = false;
    let hasTransferencia = false;

    if (item.numero_nota) {
      hasNota = true;
      linked = items.filter(l => l.numero_nota === item.numero_nota);
    } else if (item.categoria === 'transferencia') {
      hasTransferencia = true;
      if (item.transferencia_id) {
        linked = items.filter(l => l.transferencia_id === item.transferencia_id);
      } else {
        // Fallback para transferências antigas sem vínculo explícito
        const sibling = items.find(l =>
          l.id !== item.id &&
          l.categoria === 'transferencia' &&
          l.detalhamento_id === item.detalhamento_id &&
          l.data_vencimento === item.data_vencimento &&
          Number(l.valor) === Number(item.valor) &&
          l.tipo !== item.tipo
        );
        linked = sibling ? [item, sibling] : [item];
      }
    } else if (item.parcela_total > 1) {
      hasParcelas = true;
      linked = items.filter(l => l.descricao === item.descricao && l.parcela_total === item.parcela_total && l.condicao_pagamento === 'parcelado');
    } else {
      linked = [item];
    }

    setDeleteConf({ open: true, item, linked, hasNota, hasParcelas, hasTransferencia });
  };

  const confirmDelete = async () => {
    const { item, linked, hasNota } = deleteConf;
    setDeleteConf(prev => ({ ...prev, open: false }));
    const ids = linked.map(l => l.id);
    const snapshot = items;
    setItems(prev => prev.filter(l => !ids.includes(l.id)));
    try {
      if (hasNota && item.numero_nota) {
        await Promise.all([
          base44.entities.LancamentoFinanceiro.deleteMany({ numero_nota: item.numero_nota }),
          base44.entities.ItemNota.deleteMany({ numero_nota: item.numero_nota }),
        ]);
      } else if (ids.length > 1) {
        await base44.entities.LancamentoFinanceiro.deleteMany({ id: { $in: ids } });
      } else {
        await base44.entities.LancamentoFinanceiro.delete(item.id);
      }
    } catch (e) {
      setItems(snapshot);
      alert('Erro ao excluir lançamento(s).');
    }
  };

  const estornar = async (l) => {
    const prevDataPgto = l.data_pagamento;
    setItems(prev => prev.map(x => x.id === l.id ? { ...x, status: 'pendente', data_pagamento: null } : x));
    try {
      await base44.entities.LancamentoFinanceiro.update(l.id, { status: 'pendente', data_pagamento: null });
    } catch (e) {
      setItems(prev => prev.map(x => x.id === l.id ? { ...x, status: 'pago', data_pagamento: prevDataPgto } : x));
      alert('Erro ao estornar lançamento.');
    }
  };

  const confirmarBaixa = async ({ data_pagamento, conta_origem }) => {
    const l = baixa.lancamento;
    if (!l) return;
    await base44.entities.LancamentoFinanceiro.update(l.id, { status: 'pago', data_pagamento, conta_origem });
    setBaixa({ open: false, lancamento: null });
    loadData();
  };

  const derivedStatus = (l) => {
    if (l.data_pagamento) return 'pago';
    if (l.data_vencimento) {
      const venc = new Date(l.data_vencimento.length === 10 ? l.data_vencimento + 'T00:00:00' : l.data_vencimento);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      if (venc < today) return 'atrasado';
    }
    return 'pendente';
  };

  // Mapas de notas fiscais -> itens (categoria, insumo, fase) para filtros cascata
  const notaMaps = useMemo(() => {
    const categorias = {};
    const insumos = {};
    const fases = {};
    itensNota.forEach(item => {
      if (!item.numero_nota) return;
      if (!categorias[item.numero_nota]) categorias[item.numero_nota] = new Set();
      if (!insumos[item.numero_nota]) insumos[item.numero_nota] = new Set();
      if (!fases[item.numero_nota]) fases[item.numero_nota] = new Set();
      if (item.fase_obra_id) {
        fases[item.numero_nota].add(item.fase_obra_id);
        const fase = fasesObra.find(f => f.id === item.fase_obra_id);
        if (fase?.categoria) categorias[item.numero_nota].add(fase.categoria);
      }
      if (item.detalhamento_id) insumos[item.numero_nota].add(item.detalhamento_id);
    });
    return { categorias, insumos, fases };
  }, [itensNota, fasesObra]);

  const filtered = filterEmp === '' ? [] : items.filter(l =>
    (filterTipo === 'all' || l.tipo === filterTipo) &&
    (filterEmp === 'all' || l.empreendimento_id === filterEmp) &&
    (filterCategoria === 'all' || l.categoria === filterCategoria || (l.numero_nota && notaMaps.categorias[l.numero_nota]?.has(filterCategoria))) &&
    (filterStatus === 'all' || derivedStatus(l) === filterStatus) &&
    (filterFase === 'all' || l.fase_obra_id === filterFase || (l.numero_nota && notaMaps.fases[l.numero_nota]?.has(filterFase))) &&
    (filterForn === 'all' || l.fornecedor_id === filterForn) &&
    (filterInsumo === 'all' || l.detalhamento_id === filterInsumo || (l.numero_nota && notaMaps.insumos[l.numero_nota]?.has(filterInsumo))) &&
    (!filterMes || (l.data_vencimento && l.data_vencimento.startsWith(filterMes)))
  );

  const categoriaDisplay = (l) => {
    if (l.categoria) return statusLabels[l.categoria] || l.categoria;
    if (l.numero_nota && notaMaps.categorias[l.numero_nota]?.size) {
      return Array.from(notaMaps.categorias[l.numero_nota]).map(c => statusLabels[c] || c).join(', ');
    }
    return '';
  };

  const empName = (eid) => eid === ESTOQUE_ID ? ESTOQUE_LABEL : (empreendimentos.find(e => e.id === eid)?.nome || '—');
  const fornName = (fid) => fornecedores.find(f => f.id === fid)?.nome || '—';
  const insumoName = (l) => (l?.detalhamento_id ? (detalhamentos.find(d => d.id === l.detalhamento_id)?.nome) : null) || l?.detalhamento_nome || '';
  // Insumos ativos vinculados a etapas ativas (para seleção no formulário)
  const detalhamentosAtivos = detalhamentos.filter(d => d.ativo !== false && fasesObra.some(f => f.id === d.fase_obra_id));

  // Pool base com filtros upstream (cascata completa: projeto, tipo, status e mês)
  const poolBase = (() => {
    let pool = items;
    if (filterEmp !== 'all') pool = pool.filter(l => l.empreendimento_id === filterEmp);
    if (filterTipo !== 'all') pool = pool.filter(l => l.tipo === filterTipo);
    if (filterStatus !== 'all') pool = pool.filter(l => derivedStatus(l) === filterStatus);
    if (filterMes) pool = pool.filter(l => l.data_vencimento && l.data_vencimento.startsWith(filterMes));
    return pool;
  })();
  // Helper: verifica se um item de nota corresponde aos filtros upstream (projeto + mês)
  const notaMatch = (item) => {
    if (filterEmp !== 'all' && item.empreendimento_id !== filterEmp) return false;
    if (filterMes && (!item.data_emissao || !item.data_emissao.startsWith(filterMes))) return false;
    return true;
  };
  // Categorias em cascata: apenas categorias presentes no pool filtrado
  const categoriasDisponiveis = (() => {
    const fromItems = Array.from(new Set(poolBase.map(l => l.categoria).filter(Boolean)));
    const fromNotas = Array.from(new Set(
      itensNota.filter(notaMatch).flatMap(item => {
        const fase = fasesObra.find(f => f.id === item.fase_obra_id);
        return fase?.categoria ? [fase.categoria] : [];
      })
    ));
    // Sem projeto/mês selecionados, inclui também categorias ativas da entidade
    const fromEntity = (filterEmp === 'all' && !filterMes) ? categorias.filter(c => c.ativo !== false).map(c => c.nome) : [];
    return Array.from(new Set([...fromItems, ...fromNotas, ...fromEntity]))
      .sort((a, b) => (statusLabels[a] || a).localeCompare(statusLabels[b] || b));
  })();
  const fasesDisponiveis = (() => {
    let pool = poolBase;
    if (filterCategoria !== 'all') pool = pool.filter(l => l.categoria === filterCategoria || (l.numero_nota && notaMaps.categorias[l.numero_nota]?.has(filterCategoria)));
    const ids = new Set(pool.map(l => l.fase_obra_id).filter(Boolean));
    if (filterCategoria !== 'all') {
      itensNota.filter(notaMatch).forEach(item => {
        const fase = fasesObra.find(f => f.id === item.fase_obra_id);
        if (fase?.categoria === filterCategoria) ids.add(item.fase_obra_id);
      });
    } else {
      itensNota.filter(notaMatch).forEach(item => { if (item.fase_obra_id) ids.add(item.fase_obra_id); });
    }
    return fasesObra.filter(f => ids.has(f.id));
  })();
  const insumosDisponiveis = (() => {
    let pool = poolBase;
    if (filterCategoria !== 'all') pool = pool.filter(l => l.categoria === filterCategoria || (l.numero_nota && notaMaps.categorias[l.numero_nota]?.has(filterCategoria)));
    if (filterFase !== 'all') pool = pool.filter(l => l.fase_obra_id === filterFase || (l.numero_nota && notaMaps.fases[l.numero_nota]?.has(filterFase)));
    const ids = new Set(pool.map(l => l.detalhamento_id).filter(Boolean));
    itensNota.filter(notaMatch).forEach(item => {
      if (!item.detalhamento_id) return;
      if (filterCategoria !== 'all') {
        const fase = fasesObra.find(f => f.id === item.fase_obra_id);
        if (fase?.categoria !== filterCategoria) return;
      }
      if (filterFase !== 'all' && item.fase_obra_id !== filterFase) return;
      ids.add(item.detalhamento_id);
    });
    return Array.from(ids).map(id => detalhamentos.find(d => d.id === id)).filter(Boolean).sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
  })();
  const fornecedoresDisponiveis = (() => {
    let pool = poolBase;
    if (filterCategoria !== 'all') pool = pool.filter(l => l.categoria === filterCategoria || (l.numero_nota && notaMaps.categorias[l.numero_nota]?.has(filterCategoria)));
    if (filterFase !== 'all') pool = pool.filter(l => l.fase_obra_id === filterFase || (l.numero_nota && notaMaps.fases[l.numero_nota]?.has(filterFase)));
    if (filterInsumo !== 'all') pool = pool.filter(l => l.detalhamento_id === filterInsumo || (l.numero_nota && notaMaps.insumos[l.numero_nota]?.has(filterInsumo)));
    const ids = new Set(pool.map(l => l.fornecedor_id).filter(Boolean));
    return fornecedores.filter(f => ids.has(f.id));
  })();

  const faseName = (l) => (l?.fase_obra_id ? (fasesObra.find(f => f.id === l.fase_obra_id)?.nome) : null) || l?.fase_obra_nome || '';
  const colVis = (k) => !hiddenCols[k];
  const toggleCol = (k) => setHiddenCols(p => ({ ...p, [k]: !p[k] }));
  const colCount = COLS.filter(c => colVis(c.key)).length + 1;
  const limparFiltros = () => {
    setFilterTipo('all'); setFilterEmp('all'); setFilterCategoria('all'); setFilterInsumo('all');
    setFilterFase('all'); setFilterForn('all'); setFilterStatus('all'); setFilterMes('');
  };

  const handleExportCSV = () => {
    if (!sorted.length) return;
    exportLancamentosCSV(sorted, {
      empName, fornName, categoriaDisplay, insumoName, faseName, derivedStatus,
      contas: CONTAS,
      currentEmpLabel: () => filterEmp !== 'all' ? empName(filterEmp) : '',
    });
  };

  const totalReceitas = filtered.filter(l => l.tipo === 'receita').reduce((s, l) => s + (l.valor || 0), 0);
  const totalDespesas = filtered.filter(l => l.tipo === 'despesa').reduce((s, l) => s + (l.valor || 0), 0);
  const saldo = totalReceitas - totalDespesas;

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sorted = (() => {
    if (!sortKey) return filtered;
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      let av, bv;
      switch (sortKey) {
        case 'descricao': av = (a.descricao || '').toLowerCase(); bv = (b.descricao || '').toLowerCase(); break;
        case 'nota': av = a.numero_nota || ''; bv = b.numero_nota || ''; break;
        case 'fornecedor': av = fornName(a.fornecedor_id).toLowerCase(); bv = fornName(b.fornecedor_id).toLowerCase(); break;
        case 'projeto': av = empName(a.empreendimento_id).toLowerCase(); bv = empName(b.empreendimento_id).toLowerCase(); break;
        case 'categoria': av = (categoriaDisplay(a) || '').toLowerCase(); bv = (categoriaDisplay(b) || '').toLowerCase(); break;
        case 'insumo': av = insumoName(a).toLowerCase(); bv = insumoName(b).toLowerCase(); break;
        case 'etapa': av = faseName(a).toLowerCase(); bv = faseName(b).toLowerCase(); break;
        case 'vencimento': av = a.data_vencimento || ''; bv = b.data_vencimento || ''; break;
        case 'valor': av = a.valor || 0; bv = b.valor || 0; break;
        case 'status': av = derivedStatus(a); bv = derivedStatus(b); break;
        default: return 0;
      }
      if (av < bv) return -dir;
      if (av > bv) return dir;
      return 0;
    });
  })();

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div ref={contentRef} className="p-6 lg:p-8 max-w-[1600px] mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Lançamentos Financeiros</h1>
          <p className="text-slate-500 text-sm mt-1">Receitas e despesas da operação</p>
        </div>
        <div className="flex gap-2">
          <PrintButton contentRef={contentRef} title="Lançamentos Financeiros" />
          <Button onClick={handleExportCSV} variant="outline" className="border-[#1B3A5C] text-[#1B3A5C] hover:bg-[#1B3A5C] hover:text-white" disabled={!sorted.length}>
            <Download className="w-4 h-4 mr-1" /> Exportar Excel
          </Button>
          <Button onClick={() => setImportNotasOpen(true)} variant="outline" className="border-[#1B3A5C] text-[#1B3A5C] hover:bg-[#1B3A5C] hover:text-white">
            <FileUp className="w-4 h-4 mr-1" /> Importar NF-e
          </Button>
          <Button onClick={() => navigate('/notas-fiscais')} variant="outline" className="border-[#1B3A5C] text-[#1B3A5C] hover:bg-[#1B3A5C] hover:text-white">
            <Receipt className="w-4 h-4 mr-1" /> Notas Fiscais
          </Button>
          <Button
            onClick={() => {
              if (!filterEmp || filterEmp === 'all') {
                toast({ title: 'Selecione um projeto para acessar os controles auxiliares', variant: 'destructive' });
                return;
              }
              navigate(`/controles-auxiliares/${filterEmp}`);
            }}
            variant="outline"
            className="border-[#1B3A5C] text-[#1B3A5C] hover:bg-[#1B3A5C] hover:text-white"
          >
            <ClipboardList className="w-4 h-4 mr-1" /> Controles Auxiliares
          </Button>
          <Button onClick={() => setTransferOpen(true)} variant="outline" className="border-[#1B3A5C] text-[#1B3A5C] hover:bg-[#1B3A5C] hover:text-white">
            <ArrowRightLeft className="w-4 h-4 mr-1" /> Transferência de Insumos
          </Button>
          <Button onClick={openCreate} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            <Plus className="w-4 h-4 mr-1" /> Novo Lançamento
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><ArrowUpCircle className="w-4 h-4 text-green-500" /><p className="text-xs text-slate-400">Receitas</p></div>
          <p className="text-lg font-bold text-green-600">{formatCurrency(totalReceitas)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><ArrowDownCircle className="w-4 h-4 text-red-500" /><p className="text-xs text-slate-400">Despesas</p></div>
          <p className="text-lg font-bold text-red-600">{formatCurrency(totalDespesas)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><Wallet className="w-4 h-4 text-slate-500" /><p className="text-xs text-slate-400">Saldo</p></div>
          <p className={`text-lg font-bold ${saldo >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(saldo)}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <Select value={filterTipo} onValueChange={setFilterTipo}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Tipo" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos Tipos</SelectItem>
            <SelectItem value="receita">Receitas</SelectItem>
            <SelectItem value="despesa">Despesas</SelectItem>
          </SelectContent>
        </Select>
        <SearchableSelect
          value={filterEmp}
          onValueChange={setFilterEmp}
          options={[{ value: 'all', label: 'Todos os Projetos' }, ESTOQUE_OPTION, ...empreendimentos.map(e => ({ value: e.id, label: e.nome }))]}
          placeholder="Projeto"
          className="w-52"
        />
        <SearchableSelect
          value={filterCategoria}
          onValueChange={setFilterCategoria}
          options={[{ value: 'all', label: 'Todas as Categorias' }, ...categoriasDisponiveis.map(c => ({ value: c, label: statusLabels[c] || c }))]}
          placeholder="Categoria"
          className="w-44"
        />
        <SearchableSelect
          value={filterFase}
          onValueChange={setFilterFase}
          options={[{ value: 'all', label: 'Todas as Etapas' }, ...fasesDisponiveis.map(f => ({ value: f.id, label: f.nome }))]}
          placeholder="Etapa da Obra"
          className="w-44"
        />
        <SearchableSelect
          value={filterInsumo}
          onValueChange={setFilterInsumo}
          options={[{ value: 'all', label: 'Todos os Insumos' }, ...insumosDisponiveis.map(d => ({ value: d.id, label: d.nome }))]}
          placeholder="Insumo"
          className="w-48"
        />
        <SearchableSelect
          value={filterForn}
          onValueChange={setFilterForn}
          options={[{ value: 'all', label: 'Todos Fornecedores' }, ...fornecedoresDisponiveis.map(f => ({ value: f.id, label: f.nome }))]}
          placeholder="Fornecedor"
          className="w-48"
        />
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos Status</SelectItem>
            <SelectItem value="pendente">Pendente</SelectItem>
            <SelectItem value="atrasado">Atrasado</SelectItem>
            <SelectItem value="pago">Pago</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center gap-1">
          <MonthPicker value={filterMes} onChange={setFilterMes} className="w-44" />
          {filterMes && (
            <Button size="icon" variant="ghost" className="h-9 w-9 flex-shrink-0" onClick={() => setFilterMes('')}>
              <X className="w-4 h-4 text-slate-400" />
            </Button>
          )}
        </div>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="h-9"><Columns3 className="w-4 h-4 mr-1" /> Colunas</Button>
          </PopoverTrigger>
          <PopoverContent className="w-56" align="end">
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500 px-1 mb-1">Exibir colunas</p>
              {COLS.map(c => (
                <label key={c.key} className="flex items-center gap-2 px-1 py-1 rounded hover:bg-slate-50 cursor-pointer text-sm">
                  <Checkbox checked={colVis(c.key)} onCheckedChange={() => toggleCol(c.key)} />
                  <span>{c.label}</span>
                </label>
              ))}
            </div>
          </PopoverContent>
        </Popover>
        <Button variant="outline" className="h-9" onClick={limparFiltros}><FilterX className="w-4 h-4 mr-1" /> Limpar filtros</Button>
      </div>

      <div className="hidden md:block bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-[13px] table-fixed min-w-[1100px]">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
            <tr>
              {colVis('descricao') && <th className="text-left px-3 py-2 w-[210px] cursor-pointer select-none hover:text-slate-700" onClick={() => toggleSort('descricao')}>Descrição {sortKey === 'descricao' && (sortDir === 'asc' ? '↑' : '↓')}</th>}
              {colVis('nota') && <th className="text-left px-3 py-2 w-[80px] cursor-pointer select-none hover:text-slate-700" onClick={() => toggleSort('nota')}>Nota {sortKey === 'nota' && (sortDir === 'asc' ? '↑' : '↓')}</th>}
              {colVis('fornecedor') && <th className="text-left px-3 py-2 w-[140px] cursor-pointer select-none hover:text-slate-700" onClick={() => toggleSort('fornecedor')}>Fornecedor {sortKey === 'fornecedor' && (sortDir === 'asc' ? '↑' : '↓')}</th>}
              {colVis('projeto') && <th className="text-left px-3 py-2 w-[150px] cursor-pointer select-none hover:text-slate-700" onClick={() => toggleSort('projeto')}>Projeto {sortKey === 'projeto' && (sortDir === 'asc' ? '↑' : '↓')}</th>}
              {colVis('categoria') && <th className="text-left px-3 py-2 w-[120px] cursor-pointer select-none hover:text-slate-700" onClick={() => toggleSort('categoria')}>Categoria {sortKey === 'categoria' && (sortDir === 'asc' ? '↑' : '↓')}</th>}
              {colVis('insumo') && <th className="text-left px-3 py-2 w-[140px] cursor-pointer select-none hover:text-slate-700" onClick={() => toggleSort('insumo')}>Insumo {sortKey === 'insumo' && (sortDir === 'asc' ? '↑' : '↓')}</th>}
              {colVis('etapa') && <th className="text-left px-3 py-2 w-[140px] cursor-pointer select-none hover:text-slate-700" onClick={() => toggleSort('etapa')}>Etapa {sortKey === 'etapa' && (sortDir === 'asc' ? '↑' : '↓')}</th>}
              {colVis('vencimento') && <th className="text-left px-3 py-2 w-[100px] cursor-pointer select-none hover:text-slate-700" onClick={() => toggleSort('vencimento')}>Vencimento {sortKey === 'vencimento' && (sortDir === 'asc' ? '↑' : '↓')}</th>}
              {colVis('valor') && <th className="text-right px-3 py-2 w-[110px] cursor-pointer select-none hover:text-slate-700" onClick={() => toggleSort('valor')}>Valor {sortKey === 'valor' && (sortDir === 'asc' ? '↑' : '↓')}</th>}
              {colVis('status') && <th className="text-center px-3 py-2 w-[90px] cursor-pointer select-none hover:text-slate-700" onClick={() => toggleSort('status')}>Status {sortKey === 'status' && (sortDir === 'asc' ? '↑' : '↓')}</th>}
              <th className="px-3 py-2 w-[72px]"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {sorted.slice(0, 200).map(l => (
              <tr key={l.id} className="hover:bg-slate-50">
                {colVis('descricao') && <td className="px-3 py-2 font-medium text-slate-700">
                  <div className="flex items-center gap-1">
                    <span className="truncate">{l.descricao}</span>
                    {l.parcela_total > 1 && (
                      <span className="flex-shrink-0 text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200 font-medium">
                        {l.parcela_numero}/{l.parcela_total}
                      </span>
                    )}
                  </div>
                </td>}
                {colVis('nota') && <td className="px-3 py-2">
                  {l.numero_nota ? (
                    <button
                      onClick={() => setDetalheNota({ open: true, numeroNota: l.numero_nota, fornecedorNome: fornName(l.fornecedor_id) })}
                      className="flex items-center gap-1 text-[#E07B39] hover:underline font-medium"
                    >
                      <FileText className="w-3 h-3" />
                      {l.numero_nota}
                    </button>
                  ) : <span className="text-slate-300">—</span>}
                </td>}
                {colVis('fornecedor') && <td className="px-3 py-2 text-slate-500 truncate">{fornName(l.fornecedor_id)}</td>}
                {colVis('projeto') && <td className="px-3 py-2 text-slate-500 truncate">{empName(l.empreendimento_id)}</td>}
                {colVis('categoria') && <td className="px-3 py-2 text-slate-500 truncate">{categoriaDisplay(l)}</td>}
                {colVis('insumo') && <td className="px-3 py-2 text-slate-500 truncate">{insumoName(l) || <span className="text-slate-300">—</span>}</td>}
                {colVis('etapa') && <td className="px-3 py-2 text-slate-500 truncate">{faseName(l) || <span className="text-slate-300">—</span>}</td>}
                {colVis('vencimento') && <td className="px-3 py-2 text-slate-500">{formatDate(l.data_vencimento)}</td>}
                {colVis('valor') && <td className={`px-3 py-2 text-right font-medium ${l.tipo === 'receita' ? 'text-green-600' : 'text-red-600'}`}>
                  {l.tipo === 'receita' ? '+' : '-'}{formatCurrency(l.valor)}
                </td>}
                {colVis('status') && <td className="px-3 py-2 text-center">
                  <button onClick={() => derivedStatus(l) === 'pago' ? estornar(l) : setBaixa({ open: true, lancamento: l })} title={derivedStatus(l) === 'pago' ? 'Estornar baixa' : 'Baixar'}>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium cursor-pointer ${statusColors[derivedStatus(l)]}`}>{statusLabels[derivedStatus(l)]}</span>
                  </button>
                  {derivedStatus(l) === 'pago' && l.conta_origem && (
                    <span className="block text-[9px] text-slate-400 mt-0.5">{CONTAS[l.conta_origem] || l.conta_origem}</span>
                  )}
                </td>}
                <td className="px-3 py-2">
                  <div className="flex gap-1 justify-end">
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(l)}><Pencil className="w-3 h-3 text-slate-500" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleDelete(l)}><Trash2 className="w-3 h-3 text-red-400" /></Button>
                  </div>
                </td>
              </tr>
            ))}
            {filterEmp === '' && <tr><td colSpan={colCount} className="py-12 text-center text-slate-400">
              <FilterX className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              Selecione um projeto para visualizar os lançamentos.
            </td></tr>}
            {filterEmp !== '' && filtered.length === 0 && <tr><td colSpan={colCount} className="py-8 text-center text-slate-400">Nenhum lançamento encontrado.</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {filterEmp === '' && (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
            <FilterX className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="text-slate-400">Selecione um projeto para visualizar os lançamentos.</p>
          </div>
        )}
        {filterEmp !== '' && sorted.slice(0, 200).map(l => (
          <div key={l.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium text-slate-800 truncate">
                  {l.descricao}
                  {l.parcela_total > 1 && (
                    <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200 font-medium align-middle">
                      {l.parcela_numero}/{l.parcela_total}
                    </span>
                  )}
                </p>
                <p className="text-xs text-slate-400 mt-0.5 truncate">
                  {categoriaDisplay(l)}{insumoName(l) ? ` · ${insumoName(l)}` : ''} · {fornName(l.fornecedor_id)}{l.empreendimento_id ? ` · ${empName(l.empreendimento_id)}` : ''}
                </p>
              </div>
              <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium whitespace-nowrap ${statusColors[derivedStatus(l)]}`}>{statusLabels[derivedStatus(l)]}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className={`font-semibold ${l.tipo === 'receita' ? 'text-green-600' : 'text-red-600'}`}>
                  {l.tipo === 'receita' ? '+' : '-'}{formatCurrency(l.valor)}
                </p>
                <p className="text-xs text-slate-400">Venc.: {formatDate(l.data_vencimento)}{l.numero_nota ? ` · NF: ${l.numero_nota}` : ''}</p>
              </div>
              <div className="flex gap-1 flex-shrink-0">
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => derivedStatus(l) === 'pago' ? estornar(l) : setBaixa({ open: true, lancamento: l })} title={derivedStatus(l) === 'pago' ? 'Estornar baixa' : 'Baixar'}><Wallet className="w-3 h-3 text-slate-500" /></Button>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(l)} title="Editar"><Pencil className="w-3 h-3 text-slate-500" /></Button>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleDelete(l)} title="Excluir"><Trash2 className="w-3 h-3 text-red-400" /></Button>
              </div>
            </div>
          </div>
        ))}
        {filterEmp !== '' && filtered.length === 0 && <p className="text-center text-slate-400 py-8">Nenhum lançamento encontrado.</p>}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'Editar Lançamento' : 'Novo Lançamento'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            {!getEmpresaId() && (
              <div className="col-span-2">
                <Label>Empresa <span className="text-red-500">*</span></Label>
                <SearchableSelect
                  value={form.empresa_explicit}
                  onValueChange={v => setForm(f => ({ ...f, empresa_explicit: v }))}
                  options={empresas.map(e => ({ value: e.id, label: e.nome }))}
                  placeholder="Selecionar empresa..."
                />
              </div>
            )}
            <div>
              <Label>Projeto <span className="text-red-500">*</span></Label>
              <SearchableSelect
                  id="lanc-projeto"
                  nextFocusId={form.categoria === 'material' ? 'lanc-descricao' : 'lanc-valor'}
                  value={form.empreendimento_id}
                  onValueChange={v => {
                    const empSel = empreendimentos.find(e => e.id === v);
                    setForm(f => ({ ...f, empreendimento_id: v, empresa_explicit: empSel?.empresa_id || f.empresa_explicit }));
                  }}
                  options={[ESTOQUE_OPTION, ...empreendimentos.map(e => ({ value: e.id, label: e.nome }))]}
                  placeholder="Selecionar..."
                />
            </div>
            <div>
              <Label>Valor {(form.categoria === 'material' || itensExtra.length > 0) ? '(calculado)' : <span className="text-red-500">*</span>} </Label>
              {(form.categoria === 'material' || itensExtra.length > 0) ? (
                <div className="h-9 flex items-center px-3 rounded-md border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700">
                  {formatCurrency(
                    ((Number(form.quantidade) || 0) * (Number(form.valor_unitario) || 0)) + somaItens(itensExtra)
                  )}
                </div>
              ) : (
                <MoneyInput id="lanc-valor" value={form.valor} onChange={v => setForm(f => ({ ...f, valor: v }))} />
              )}
            </div>
            <div className="col-span-2"><Label>Descrição</Label><Input id="lanc-descricao" value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} /></div>
            <div>
              <Label>Nota / Documento</Label>
              <Input
                value={form.numero_nota || ''}
                disabled={!!editing && !!editing.numero_nota}
                placeholder="Opcional"
                onChange={e => setForm(f => ({ ...f, numero_nota: e.target.value }))}
              />
            </div>
            <div>
              <Label>Insumo</Label>
              <div className="flex gap-1">
                <SearchableSelect
                   id="lanc-insumo"
                   nextFocusId="lanc-quantidade"
                   value={form.detalhamento_id || 'none'}
                   onValueChange={v => {
                     const detId = v === 'none' ? '' : v;
                     const det = detalhamentos.find(d => d.id === detId);
                     const tipoFromInsumo = det?.tipo ? (String(det.tipo).toLowerCase().startsWith('rec') ? 'receita' : 'despesa') : form.tipo;
                     const faseDoInsumo = det?.fase_obra_id ? fasesObra.find(f => f.id === det.fase_obra_id) : null;
                     // Quando o projeto é Estoque, busca o último preço pago para o insumo selecionado
                     let ultimoPreco = null;
                     if (form.empreendimento_id === ESTOQUE_ID && detId) {
                       const comPreco = items
                         .filter(l => l.detalhamento_id === detId && l.valor_unitario)
                         .sort((a, b) => {
                           const da = a.data_pagamento || a.data_vencimento || a.created_date || '';
                           const db = b.data_pagamento || b.data_vencimento || b.created_date || '';
                           return db.localeCompare(da);
                         });
                       if (comPreco.length) ultimoPreco = Number(comPreco[0].valor_unitario);
                     }
                     setForm(f => {
                       const valorUnit = ultimoPreco ?? f.valor_unitario;
                       return {
                         ...f,
                         detalhamento_id: detId,
                         tipo: tipoFromInsumo,
                         fase_obra_id: det?.fase_obra_id || '',
                         categoria: faseDoInsumo?.categoria || 'outros',
                         valor_unitario: valorUnit,
                         valor: f.categoria === 'material' ? Math.round(((Number(f.quantidade) || 0) * (Number(valorUnit) || 0)) * 100) / 100 : f.valor,
                       };
                     });
                   }}
                   options={[{ value: 'none', label: '—' }, ...detalhamentosAtivos.map(d => ({ value: d.id, label: d.nome }))]}
                   placeholder="Selecionar..."
                 />
                <Button type="button" variant="outline" size="icon" className="h-9 w-9 flex-shrink-0" onClick={() => setDetDialogOpen(true)} title="Novo insumo">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <div>
              <Label>Etapa da Obra</Label>
              <div className="flex gap-1">
                <SearchableSelect
                   skipTab
                   value={form.fase_obra_id || 'none'}
                   onValueChange={v => {
                     const fase = fasesObra.find(f => f.id === (v === 'none' ? '' : v));
                     setForm(f => ({ ...f, fase_obra_id: v === 'none' ? '' : v, detalhamento_id: '', categoria: fase?.categoria || 'outros' }));
                   }}
                   options={[{ value: 'none', label: '—' }, ...fasesObra.map(f => ({ value: f.id, label: f.nome }))]}
                   placeholder="Selecionar..."
                 />
                <Button type="button" variant="outline" size="icon" className="h-9 w-9 flex-shrink-0" onClick={() => setFaseDialogOpen(true)} title="Nova etapa da obra">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <>
              <div>
                <Label>Quantidade {form.categoria === 'material' && <span className="text-red-500">*</span>}</Label>
                <Input id="lanc-quantidade" type="number" min="0" step="any" value={form.quantidade} disabled={editing && !!form.numero_nota} onChange={e => {
                  const q = e.target.value;
                  if (form.categoria === 'material') {
                    setForm(f => ({ ...f, quantidade: q, valor: Math.round(((Number(q) || 0) * (Number(f.valor_unitario) || 0)) * 100) / 100 }));
                  } else {
                    setForm(f => ({ ...f, quantidade: q }));
                  }
                }} />
              </div>
              <div>
                <Label>Valor Unitário {form.categoria === 'material' && <span className="text-red-500">*</span>}</Label>
                <MoneyInput value={form.valor_unitario} disabled={editing && !!form.numero_nota} onChange={v => {
                  if (form.categoria === 'material') {
                    setForm(f => ({ ...f, valor_unitario: v, valor: Math.round(((Number(f.quantidade) || 0) * (Number(v) || 0)) * 100) / 100 }));
                  } else {
                    setForm(f => ({ ...f, valor_unitario: v }));
                  }
                }} />
              </div>
              {editing && !!form.numero_nota && (
                <p className="col-span-2 text-xs text-amber-600 -mt-2">Quantidade e valor unitário não podem ser alterados em lançamentos vinculados a uma nota fiscal.</p>
              )}
            </>
            {!editing && (
              <ItensLancamentoSection
                itens={itensExtra}
                onChange={setItensExtra}
                detalhamentos={detalhamentosAtivos}
                fasesObra={fasesObra}
                onNovoInsumo={() => setDetDialogOpen(true)}
              />
            )}
            {form.tipo === 'despesa' && (
              <div>
                <Label>Fornecedor</Label>
                <div className="flex gap-1">
                  <SearchableSelect
                     id="lanc-fornecedor"
                     nextFocusId="lanc-data-venc"
                     value={form.fornecedor_id}
                     onValueChange={v => setForm(f => ({ ...f, fornecedor_id: v }))}
                     options={fornecedores.map(f => ({ value: f.id, label: f.nome }))}
                     placeholder="Selecionar..."
                   />
                  <Button type="button" variant="outline" size="icon" className="h-9 w-9 flex-shrink-0" onClick={() => setFornDialogOpen(true)}>
                    <UserPlus className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
            {form.tipo === 'receita' && (
              <div>
                <Label>Comprador</Label>
                <SearchableSelect
                   id="lanc-comprador"
                   nextFocusId="lanc-data-venc"
                   value={form.comprador_id}
                   onValueChange={v => setForm(f => ({ ...f, comprador_id: v }))}
                   options={compradores.map(c => ({ value: c.id, label: c.nome }))}
                   placeholder="Selecionar..."
                 />
              </div>
            )}
            <div>
              <Label>Condição de Pagamento</Label>
              <SearchableSelect
                 skipTab
                 value={form.condicao_pagamento}
                 onValueChange={v => setForm(f => ({ ...f, condicao_pagamento: v }))}
                 options={[{ value: 'a_vista', label: 'À Vista' }, { value: 'parcelado', label: 'Parcelado' }]}
               />
            </div>
            {form.condicao_pagamento === 'parcelado' && !editing && (
              <div>
                <Label>Nº de Parcelas</Label>
                <Input id="lanc-num-parcelas" tabIndex={-1} type="number" min="2" value={form.num_parcelas} onChange={e => setForm(f => ({ ...f, num_parcelas: e.target.value }))} />
              </div>
            )}
            <div><Label>Data Vencimento</Label><Input id="lanc-data-venc" type="date" value={form.data_vencimento} onChange={e => setForm(f => ({ ...f, data_vencimento: e.target.value }))} /></div>
            <div><Label>Data Pagamento</Label><Input type="date" value={form.data_pagamento} onChange={e => setForm(f => ({ ...f, data_pagamento: e.target.value }))} /></div>
            <div className="col-span-2 border-t pt-3 mt-1">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox tabIndex={-1} checked={form.recorrente} onCheckedChange={(v) => setForm(f => ({ ...f, recorrente: !!v }))} />
                <span>Lançamento recorrente (repete para projeção do fluxo de caixa)</span>
              </label>
            </div>
            {form.recorrente && (
              <>
                <div>
                  <Label>Frequência</Label>
                  <SearchableSelect
                     skipTab
                     value={form.frequencia_recorrencia}
                     onValueChange={v => setForm(f => ({ ...f, frequencia_recorrencia: v }))}
                     options={[{ value: 'mensal', label: 'Mensal' }, { value: 'quinzenal', label: 'Quinzenal' }, { value: 'semanal', label: 'Semanal' }, { value: 'anual', label: 'Anual' }]}
                   />
                </div>
                <div><Label>Repetir até (opcional)</Label><Input tabIndex={-1} type="date" value={form.recorrencia_fim} onChange={e => setForm(f => ({ ...f, recorrencia_fim: e.target.value }))} /></div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <NotaDetalheDialog
        open={detalheNota.open}
        onOpenChange={(v) => setDetalheNota(prev => ({ ...prev, open: v }))}
        numeroNota={detalheNota.numeroNota}
        fornecedorNome={detalheNota.fornecedorNome}
      />

      <FornecedorQuickDialog
        open={fornDialogOpen}
        onOpenChange={setFornDialogOpen}
        onSaved={handleFornSaved}
        empresas={empresas}
        empresaId={getEmpresaId() || form.empresa_explicit || ''}
      />

      <FaseObraQuickDialog
        open={faseDialogOpen}
        onOpenChange={setFaseDialogOpen}
        onSaved={handleFaseSaved}
        fasesAtuais={fasesObra}
        categorias={categorias}
      />

      <DetalhamentoQuickDialog
        open={detDialogOpen}
        onOpenChange={setDetDialogOpen}
        onSaved={handleDetSaved}
        fasesObra={fasesObra}
        faseObraIdPreset={form.fase_obra_id}
      />

      <BaixaLancamentoDialog
        open={baixa.open}
        onOpenChange={(v) => setBaixa(prev => ({ ...prev, open: v }))}
        lancamento={baixa.lancamento}
        onConfirm={confirmarBaixa}
      />

      <Dialog open={deleteConf.open} onOpenChange={(v) => setDeleteConf(prev => ({ ...prev, open: v }))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              Confirmar Exclusão
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-slate-600">
              Tem certeza que deseja excluir o lançamento <strong>"{deleteConf.item?.descricao}"</strong>?
            </p>
            {deleteConf.hasNota && (
              <div className="bg-red-50 border border-red-200 rounded-md p-3 text-sm text-red-700 space-y-1">
                {(deleteConf.item?.numero_nota || '').startsWith('MAN-') ? (
                  <>
                    <p className="font-semibold">⚠️ Este lançamento possui itens detalhados.</p>
                    <p>O lançamento <strong>{deleteConf.item?.numero_nota}</strong> e o detalhamento dos seus insumos serão excluídos.</p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold">⚠️ Esta nota possui {deleteConf.linked.length} lançamento(s) vinculado(s).</p>
                    <p>Todos os {deleteConf.linked.length} lançamento(s) da nota <strong>{deleteConf.item?.numero_nota}</strong> e seus itens detalhados serão excluídos.</p>
                  </>
                )}
              </div>
            )}
            {deleteConf.hasParcelas && !deleteConf.hasNota && (
              <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-sm text-amber-700 space-y-1">
                <p className="font-semibold">⚠️ Este lançamento possui {deleteConf.linked.length} parcela(s) vinculada(s).</p>
                <p>Todas as {deleteConf.linked.length} parcela(s) serão excluídas.</p>
              </div>
            )}
            {deleteConf.hasTransferencia && !deleteConf.hasNota && (
              <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-sm text-amber-700 space-y-1">
                <p className="font-semibold">⚠️ Esta é uma transferência de insumos.</p>
                <p>Os {deleteConf.linked.length} lançamento(s) vinculados (origem e destino) serão excluídos.</p>
              </div>
            )}
            {!deleteConf.hasNota && !deleteConf.hasParcelas && !deleteConf.hasTransferencia && (
              <p className="text-sm text-slate-500">Esta ação não pode ser desfeita.</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConf(prev => ({ ...prev, open: false }))}>Cancelar</Button>
            <Button variant="destructive" onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
              <Trash2 className="w-4 h-4 mr-1" /> Excluir {deleteConf.linked.length > 1 ? `${deleteConf.linked.length} Registros` : 'Registro'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <TransferenciaInsumosDialog
        open={transferOpen}
        onOpenChange={setTransferOpen}
        empreendimentos={empreendimentos}
        detalhamentos={detalhamentos}
        fasesObra={fasesObra}
        onSaved={() => loadData()}
      />

      <ImportarNotasDialog
        open={importNotasOpen}
        onClose={() => setImportNotasOpen(false)}
        onImported={() => loadData()}
      />
    </div>
  );
}