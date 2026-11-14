import React, { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';
import { Upload, FileUp, CheckCircle2, AlertCircle, Loader2, FileStack, Calendar, Plus, FileDown, AlertTriangle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { base44 } from '@/api/base44Client';
import { parseNFeXML } from '@/lib/nfeParser';
import NotaPreviewCard from '@/components/notas/NotaPreviewCard';
import FaseObraQuickDialog from '@/components/fases/FaseObraQuickDialog';
import DetalhamentoQuickDialog from '@/components/fases/DetalhamentoQuickDialog';
import { formatCurrency } from '@/lib/format';
import { useAuth } from '@/lib/AuthContext';
import { filterFasesByEmpresa } from '@/lib/faseFilter';
import { ESTOQUE_OPTION } from '@/lib/estoqueConstants';

export default function ImportarNotas({ embedded, onClose, onImported }) {
  const { user } = useAuth();
  const empresaId = user?.empresa_id;
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [empreendimentoId, setEmpreendimentoId] = useState('');
  const [notas, setNotas] = useState([]);
  const [dataPagamento, setDataPagamento] = useState('');
  const [dataVencimento, setDataVencimento] = useState('');
  const [formaPagamento, setFormaPagamento] = useState('');
  const [condicaoPagamento, setCondicaoPagamento] = useState('a_vista');
  const [numParcelas, setNumParcelas] = useState('1');
  const [fasesObra, setFasesObra] = useState([]);
  const [detalhamentos, setDetalhamentos] = useState([]);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [loadingEmp, setLoadingEmp] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [faseDialogOpen, setFaseDialogOpen] = useState(false);
  const [detDialogOpen, setDetDialogOpen] = useState(false);
  const [duplicateNotas, setDuplicateNotas] = useState([]);
  const [duplicateDialogOpen, setDuplicateDialogOpen] = useState(false);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);
  const fileInputRef = useRef(null);
  const { toast } = useToast();

  useEffect(() => {
    Promise.all([
      base44.entities.Empreendimento.list(),
      base44.entities.FaseObra.filter({ ativa: true }),
      base44.entities.DetalhamentoFase.list('-created_date', 1000),
    ])
      .then(([emps, fases, dets]) => {
        setEmpreendimentos([...emps].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
        const fasesFiltradas = filterFasesByEmpresa(fases);
        setFasesObra(fasesFiltradas.sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
        const fasesAtivasIds = new Set(fasesFiltradas.map(f => f.id));
        setDetalhamentos([...dets].filter(d => d.ativo !== false && fasesAtivasIds.has(d.fase_obra_id)).sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
      })
      .catch(() => toast({ title: 'Erro ao carregar dados', variant: 'destructive' }))
      .finally(() => setLoadingEmp(false));
  }, []);

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList).filter(f => f.name.toLowerCase().endsWith('.xml'));
    if (files.length === 0) {
      toast({ title: 'Selecione apenas arquivos XML', variant: 'destructive' });
      return;
    }

    for (const file of files) {
      try {
        const text = await file.text();
        const notaData = parseNFeXML(text);
        setNotas(prev => [...prev, { id: `${Date.now()}-${file.name}-${Math.random()}`, fileName: file.name, nota: notaData, xmlContent: text, error: null }]);
      } catch (err) {
        setNotas(prev => [...prev, { id: `${Date.now()}-${file.name}-${Math.random()}`, fileName: file.name, nota: null, error: err.message }]);
      }
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const removeNota = (id) => {
    setNotas(prev => prev.filter(n => n.id !== id));
  };

  const handleItemFaseChange = (notaId, itemIndex, faseId) => {
    setNotas(prev => prev.map(n => {
      if (n.id !== notaId) return n;
      const updatedItens = [...n.nota.itens];
      updatedItens[itemIndex] = { ...updatedItens[itemIndex], fase_obra_id: faseId, detalhamento_id: '' };
      return { ...n, nota: { ...n.nota, itens: updatedItens } };
    }));
  };

  const handleItemDetalhamentoChange = (notaId, itemIndex, detalhamentoId) => {
    setNotas(prev => prev.map(n => {
      if (n.id !== notaId) return n;
      const updatedItens = [...n.nota.itens];
      const det = detalhamentoId ? detalhamentos.find(d => d.id === detalhamentoId) : null;
      updatedItens[itemIndex] = {
        ...updatedItens[itemIndex],
        detalhamento_id: detalhamentoId,
        fase_obra_id: det?.fase_obra_id || updatedItens[itemIndex].fase_obra_id || '',
      };
      return { ...n, nota: { ...n.nota, itens: updatedItens } };
    }));
  };

  const handleFaseSaved = (novaFase) => {
    setFasesObra(prev => [...prev, novaFase].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
  };

  const handleDetSaved = (novoDet) => {
    setDetalhamentos(prev => [...prev, novoDet].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
  };

  const validNotas = notas.filter(n => n.nota);
  const valorTotalNotas = validNotas.reduce((sum, n) => sum + n.nota.valorTotal, 0);

  const buildNfLabel = (nota) => `NF ${nota.numero}${nota.serie ? '/' + nota.serie : ''}`;

  const handleProjectChange = async (empId) => {
    setEmpreendimentoId(empId);
    if (!empId || validNotas.length === 0) return;

    setCheckingDuplicates(true);
    try {
      const existingLans = await base44.entities.LancamentoFinanceiro.filter({ empreendimento_id: empId });
      const existingNotas = new Set(
        (existingLans || []).filter(l => l.numero_nota).map(l => l.numero_nota)
      );
      const dups = validNotas.filter(n => existingNotas.has(buildNfLabel(n.nota)));
      if (dups.length > 0) {
        setDuplicateNotas(dups);
        setDuplicateDialogOpen(true);
      }
    } catch (err) {
      console.error('Erro ao verificar duplicatas:', err);
    } finally {
      setCheckingDuplicates(false);
    }
  };

  const handleApplyDetalhamentoToAll = (notaId, detalhamentoId) => {
    const det = detalhamentoId ? detalhamentos.find(d => d.id === detalhamentoId) : null;
    setNotas(prev => prev.map(n => {
      if (n.id !== notaId) return n;
      const updatedItens = n.nota.itens.map(item => ({
        ...item,
        detalhamento_id: detalhamentoId,
        fase_obra_id: det?.fase_obra_id || item.fase_obra_id || '',
      }));
      return { ...n, nota: { ...n.nota, itens: updatedItens } };
    }));
  };

  const handleImport = async () => {
    if (!empreendimentoId) {
      toast({ title: 'Selecione um projeto', variant: 'destructive' });
      return;
    }
    if (validNotas.length === 0) {
      toast({ title: 'Nenhuma nota válida para importar', variant: 'destructive' });
      return;
    }
    const isParcelado = condicaoPagamento === 'parcelado' && Number(numParcelas) > 1;
    if (isParcelado && !dataVencimento) {
      toast({ title: 'Data de Vencimento é obrigatória para pagamento parcelado', variant: 'destructive' });
      return;
    }

    setImporting(true);
    setImportResult(null);

    try {
      const fornecedoresMap = {};

      for (const n of validNotas) {
        const cnpj = n.nota.fornecedor.cnpj;
        if (!cnpj || fornecedoresMap[cnpj]) continue;

        const existing = await base44.entities.Fornecedor.filter({ cnpj });
        if (existing && existing.length > 0) {
          fornecedoresMap[cnpj] = { id: existing[0].id, nome: existing[0].nome };
        } else {
          const novo = await base44.entities.Fornecedor.create({
            nome: n.nota.fornecedor.nome,
            cnpj: cnpj,
            telefone: n.nota.fornecedor.telefone || undefined,
            cidade: n.nota.fornecedor.cidade || undefined,
            estado: n.nota.fornecedor.estado || undefined,
            categoria_servico: 'construcao',
            empresa_id: empresaId || undefined,
          });
          fornecedoresMap[cnpj] = { id: novo.id, nome: novo.nome };
        }
      }

      // Criar uma despesa por nota + itens detalhados
      let totalDespesas = 0;
      let totalItens = 0;
      const numParc = isParcelado ? Number(numParcelas) : 1;

      let totalCreditosICMS = 0;
      let notasSemCredito = 0;

      for (const n of validNotas) {
        const f = n.nota;
        const forn = fornecedoresMap[f.fornecedor.cnpj] || {};
        const nfLabel = buildNfLabel(f);
        const descBase = `${nfLabel} (${f.itens.length} ${f.itens.length === 1 ? 'item' : 'itens'})`;
        const valorParcela = isParcelado ? Math.round((f.valorTotal / numParc) * 100) / 100 : f.valorTotal;
        // Data de vencimento: usa a data preenchida, senão a data de emissão da nota
        const baseDate = dataVencimento
          ? new Date(dataVencimento + 'T00:00:00')
          : (f.dataEmissao ? new Date(f.dataEmissao + 'T00:00:00') : new Date());

        // Upload do arquivo XML para armazenamento privado
        let xmlFileUri = null;
        if (n.xmlContent) {
          try {
            const xmlBlob = new File([n.xmlContent], n.fileName || `${nfLabel}.xml`, { type: 'text/xml' });
            const uploadRes = await base44.integrations.Core.UploadPrivateFile({ file: xmlBlob });
            xmlFileUri = uploadRes?.file_uri || null;
          } catch (uploadErr) {
            console.error('Erro ao salvar XML:', uploadErr);
          }
        }

        // Crédito tributário ICMS
        const valorCreditoICMS = f.valorCreditoICMS || 0;
        if (valorCreditoICMS > 0) {
          totalCreditosICMS += valorCreditoICMS;
        } else {
          notasSemCredito++;
        }

        let firstLancamentoId = null;

        for (let i = 0; i < numParc; i++) {
          const venc = new Date(baseDate);
          venc.setMonth(venc.getMonth() + i);
          const descricao = descBase;
          // Data de pagamento informada = parcela já quitada (não entra como pendente na Agenda)
          const pago = !!dataPagamento && i === 0;

          const lancamento = await base44.entities.LancamentoFinanceiro.create({
            tipo: 'despesa',
            empresa_id: empresaId || undefined,
            empreendimento_id: empreendimentoId,
            categoria: 'material',
            descricao,
            valor: valorParcela,
            data_vencimento: venc.toISOString().split('T')[0],
            data_pagamento: pago ? dataPagamento : undefined,
            forma_pagamento: formaPagamento || undefined,
            condicao_pagamento: isParcelado ? 'parcelado' : 'a_vista',
            parcela_numero: i + 1,
            parcela_total: numParc,
            numero_nota: nfLabel,
            status: pago ? 'pago' : 'pendente',
            fornecedor_id: forn.id || undefined,
            valor_credito_icms: i === 0 ? valorCreditoICMS : 0,
            xml_file_uri: i === 0 ? xmlFileUri || undefined : undefined,
          });
          totalDespesas++;
          if (i === 0) firstLancamentoId = lancamento.id;
        }

        // 2. Criar itens detalhados da nota (vinculados à primeira parcela)
        const itensData = f.itens.map((item) => {
          const fase = fasesObra.find(fa => fa.id === item.fase_obra_id);
          const detalh = item.detalhamento_id ? detalhamentos.find(d => d.id === item.detalhamento_id) : null;
          return {
            lancamento_id: firstLancamentoId,
            empresa_id: empresaId || undefined,
            empreendimento_id: empreendimentoId,
            numero_nota: nfLabel,
            fornecedor_id: forn.id || undefined,
            fornecedor_nome: f.fornecedor.nome,
            item_codigo: item.codigo,
            item_descricao: item.descricao,
            ncm: item.ncm,
            unidade: item.unidade,
            quantidade: item.quantidade,
            valor_unitario: item.valorUnitario,
            valor_total: item.valor,
            fase_obra_id: item.fase_obra_id || undefined,
            fase_obra_nome: fase ? `${fase.codigo} - ${fase.nome}` : undefined,
            detalhamento_id: item.detalhamento_id || undefined,
            detalhamento_nome: detalh ? detalh.nome : undefined,
            data_emissao: f.dataEmissao || undefined,
          };
        });

        await base44.entities.ItemNota.bulkCreate(itensData);
        totalItens += itensData.length;

        // 3. Atualizar lista de materiais com o valor unitário da última compra
        //    Busca apenas por detalhamento_id + empresa (unifica por insumo, não por descrição da nota)
        for (const item of itensData) {
          if (!item.detalhamento_id || item.valor_unitario == null) continue;
          const filtroMat = {
            empresa_id: empresaId || undefined,
            detalhamento_id: item.detalhamento_id,
          };
          const existentes = await base44.entities.Material.filter(filtroMat);
          const dadosMat = {
            nome: item.detalhamento_nome || undefined,
            detalhamento_id: item.detalhamento_id,
            detalhamento_nome: item.detalhamento_nome || undefined,
            fase_obra_id: item.fase_obra_id || undefined,
            fase_obra_nome: item.fase_obra_nome || undefined,
            unidade: item.unidade || undefined,
            valor_unitario_ultima_compra: item.valor_unitario,
            ultima_data_compra: item.data_emissao || undefined,
            ultimo_fornecedor_id: item.fornecedor_id || undefined,
            ultimo_fornecedor_nome: item.fornecedor_nome || undefined,
          };
          let materialId;
          if (existentes && existentes.length > 0) {
            await base44.entities.Material.update(existentes[0].id, dadosMat);
            materialId = existentes[0].id;
          } else {
            const novoMat = await base44.entities.Material.create({ ...filtroMat, ...dadosMat });
            materialId = novoMat.id;
          }
          // Registra no histórico de preços (mantém a descrição original do item da nota)
          if (materialId && item.valor_unitario != null) {
            await base44.entities.HistoricoPrecoMaterial.create({
              empresa_id: empresaId || undefined,
              material_id: materialId,
              material_nome: item.detalhamento_nome || undefined,
              detalhamento_id: item.detalhamento_id,
              detalhamento_nome: item.detalhamento_nome || undefined,
              fase_obra_id: item.fase_obra_id || undefined,
              fase_obra_nome: item.fase_obra_nome || undefined,
              data_registro: item.data_emissao || undefined,
              valor_unitario: item.valor_unitario,
              quantidade: item.quantidade || undefined,
              fornecedor_id: item.fornecedor_id || undefined,
              fornecedor_nome: item.fornecedor_nome || undefined,
              numero_nota: item.numero_nota || undefined,
              origem: 'nfe',
            });
          }
        }
      }

      setImportResult({
        success: true,
        despesas: totalDespesas,
        itens: totalItens,
        fornecedores: Object.keys(fornecedoresMap).length,
        creditosICMS: totalCreditosICMS,
        notasSemCredito,
      });
      setNotas([]);
      setEmpreendimentoId('');
      setDataPagamento('');
      setDataVencimento('');
      setFormaPagamento('');
      setCondicaoPagamento('a_vista');
      setNumParcelas('1');
      toast({
        title: `${totalDespesas} despesa(s) e ${totalItens} item(ns) criados!`,
        description: `${Object.keys(fornecedoresMap).length} fornecedor(es) · Crédito ICMS: ${formatCurrency(totalCreditosICMS)}${notasSemCredito > 0 ? ` · ${notasSemCredito} nota(s) sem crédito` : ''}`,
        duration: 4000,
      });
      if (onImported) onImported();
      if (onClose) onClose();
    } catch (err) {
      toast({
        title: 'Erro ao importar notas',
        description: err.message || 'Falha na importação',
        variant: 'destructive',
      });
    } finally {
      setImporting(false);
    }
  };

  if (loadingEmp) {
    return (
      <div className="flex items-center justify-center h-full py-20">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className={`space-y-5 ${embedded ? '' : 'p-4 md:p-6 max-w-5xl mx-auto'}`}>
      {/* Header */}
      {!embedded && (
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-[#1B3A5C]">Importar Notas Fiscais (XML)</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Importe XML de NF-e: cada nota gera uma despesa e salva todos os itens com etapa da obra para relatórios detalhados.
        </p>
      </div>
      )}

      {/* Upload zone */}
      <Card
        className={`p-6 border-2 border-dashed transition-colors cursor-pointer ${dragging ? 'border-[#E07B39] bg-orange-50' : 'border-border hover:border-muted-foreground/40'}`}
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xml"
          multiple
          className="hidden"
          onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
        />
        <div className="flex flex-col items-center justify-center text-center py-6 gap-2">
          <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center">
            <Upload className="w-6 h-6 text-[#E07B39]" />
          </div>
          <p className="font-medium text-sm">Arraste arquivos XML aqui ou clique para selecionar</p>
          <p className="text-xs text-muted-foreground">Você pode selecionar vários arquivos .xml de NF-e</p>
        </div>
      </Card>

      {/* Dica de download do XML */}
      <div className="flex items-start gap-3 p-3 rounded-lg border border-blue-200 bg-blue-50 text-blue-900">
        <FileDown className="w-4 h-4 mt-0.5 flex-shrink-0 text-blue-600" />
        <div className="text-sm space-y-0.5">
          <p className="font-medium">Não tem o arquivo XML da nota?</p>
          <p className="text-blue-800 text-xs">
            Acesse o site{' '}
            <a href="https://meudanfe.com.br/" target="_blank" rel="noopener noreferrer" className="font-semibold underline hover:text-blue-700">
              meudanfe.com.br
            </a>{' '}
            ou outro de sua preferência, digite a chave de acesso da NF-e (44 dígitos) e baixe o arquivo XML para importar aqui.
          </p>
        </div>
      </div>

      {/* Configuração de importação */}
      {validNotas.length > 0 && (
        <Card className="p-4 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Projeto de Destino *</Label>
            <Select value={empreendimentoId} onValueChange={handleProjectChange}>
              <SelectTrigger><SelectValue placeholder="Selecione o projeto" /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ESTOQUE_OPTION.value}>{ESTOQUE_OPTION.label}</SelectItem>
                {empreendimentos.map((emp) => (
                  <SelectItem key={emp.id} value={emp.id}>{emp.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Datas e forma de pagamento */}
          <div className="grid md:grid-cols-4 gap-4 pt-2 border-t">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Data da Nota
              </Label>
              <Input
                value={validNotas.length === 1 ? validNotas[0].nota.dataEmissao : validNotas.length > 1 ? 'Múltiplas notas' : ''}
                readOnly
                className="bg-muted/50 text-muted-foreground"
                placeholder="-"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Data de Vencimento
                {condicaoPagamento === 'parcelado' && <span className="text-red-500">*</span>}
              </Label>
              <Input
                type="date"
                value={dataVencimento}
                onChange={(e) => setDataVencimento(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Em branco = data da nota</p>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Data para Pagamento
              </Label>
              <Input
                type="date"
                value={dataPagamento}
                onChange={(e) => setDataPagamento(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Forma de Pagamento</Label>
              <Select value={formaPagamento} onValueChange={setFormaPagamento}>
                <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pix">Pix</SelectItem>
                  <SelectItem value="cartao_credito">Cartão de Crédito</SelectItem>
                  <SelectItem value="debito_conta">Débito em Conta</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Condição de pagamento */}
          <div className="grid md:grid-cols-2 gap-4 pt-2 border-t">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Condição de Pagamento</Label>
              <Select value={condicaoPagamento} onValueChange={setCondicaoPagamento}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="a_vista">À Vista</SelectItem>
                  <SelectItem value="parcelado">Parcelado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {condicaoPagamento === 'parcelado' && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Nº de Parcelas (por nota)</Label>
                <Input
                  type="number"
                  min="2"
                  value={numParcelas}
                  onChange={(e) => setNumParcelas(e.target.value)}
                />
              </div>
            )}
          </div>

          {/* Resumo + botão importar */}
          <div className="flex items-center justify-between pt-2 border-t">
            <div className="text-sm">
              <span className="text-muted-foreground">{validNotas.length} nota(s) · </span>
              <span className="font-semibold text-[#1B3A5C]">{formatCurrency(valorTotalNotas)} em despesas</span>
            </div>
            <Button onClick={handleImport} disabled={importing || checkingDuplicates} className="bg-[#E07B39] hover:bg-[#c96a2e]">
              {(importing || checkingDuplicates) ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> {checkingDuplicates ? 'Verificando...' : 'Importando...'}</> : <><FileUp className="w-4 h-4 mr-2" /> Importar Despesas</>}
            </Button>
          </div>
        </Card>
      )}

      {/* Resultado de sucesso */}
      {importResult && (
        <Card className="p-4 border-green-200 bg-green-50">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
            <div className="text-sm space-y-0.5">
              <p className="font-semibold text-green-800">{importResult.despesas} despesa(s) e {importResult.itens} item(ns) criados!</p>
              <p className="text-green-700 text-xs">{importResult.fornecedores} fornecedor(es) vinculado(s) automaticamente.</p>
              {importResult.creditosICMS > 0 && (
                <p className="text-green-700 text-xs">Crédito tributário ICMS total: <span className="font-semibold">{formatCurrency(importResult.creditosICMS)}</span></p>
              )}
              {importResult.notasSemCredito > 0 && (
                <p className="text-amber-700 text-xs flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  {importResult.notasSemCredito} nota(s) não gerou(geraram) crédito tributário para a empresa.
                </p>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Notas com erro */}
      {notas.filter(n => n.error).length > 0 && (
        <Card className="p-4 border-red-200 bg-red-50">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <p className="text-sm font-semibold text-red-800">Arquivos com erro de leitura</p>
          </div>
          <div className="space-y-1.5">
            {notas.filter(n => n.error).map((n) => (
              <div key={n.id} className="flex items-center justify-between text-xs">
                <span className="text-red-700 font-mono">{n.fileName}</span>
                <span className="text-red-600">{n.error}</span>
                <Button variant="ghost" size="sm" onClick={() => removeNota(n.id)} className="h-6 px-2 text-red-600">
                  Remover
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Ações rápidas de cadastro de fase/detalhamento */}
      {validNotas.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Faltam etapas ou detalhamentos?</span>
          <Button type="button" variant="outline" size="sm" onClick={() => setFaseDialogOpen(true)} className="border-[#1B3A5C] text-[#1B3A5C] hover:bg-[#1B3A5C] hover:text-white h-7 text-xs">
            <Plus className="w-3.5 h-3.5 mr-1" /> Nova Etapa
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => setDetDialogOpen(true)} className="border-[#1B3A5C] text-[#1B3A5C] hover:bg-[#1B3A5C] hover:text-white h-7 text-xs">
            <Plus className="w-3.5 h-3.5 mr-1" /> Novo Detalhamento
          </Button>
        </div>
      )}

      {/* Preview das notas válidas */}
      {validNotas.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <FileStack className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold">Notas importadas ({validNotas.length})</h2>
          </div>
          {validNotas.map((n) => (
            <NotaPreviewCard
              key={n.id}
              nota={n.nota}
              notaId={n.id}
              onRemove={() => removeNota(n.id)}
              fasesObra={fasesObra}
              detalhamentos={detalhamentos}
              onItemFaseChange={(itemIndex, faseId) => handleItemFaseChange(n.id, itemIndex, faseId)}
              onItemDetalhamentoChange={(itemIndex, detId) => handleItemDetalhamentoChange(n.id, itemIndex, detId)}
              onApplyDetalhamentoToAll={(detId) => handleApplyDetalhamentoToAll(n.id, detId)}
              onNovaFase={() => setFaseDialogOpen(true)}
              onNovoDetalhamento={() => setDetDialogOpen(true)}
            />
          ))}
        </div>
      )}

      <FaseObraQuickDialog
        open={faseDialogOpen}
        onOpenChange={setFaseDialogOpen}
        onSaved={handleFaseSaved}
        fasesAtuais={fasesObra}
      />

      <DetalhamentoQuickDialog
        open={detDialogOpen}
        onOpenChange={setDetDialogOpen}
        onSaved={handleDetSaved}
        fasesObra={fasesObra}
      />

      <AlertDialog open={duplicateDialogOpen} onOpenChange={setDuplicateDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Nota(s) já importada(s) neste projeto
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  As seguintes notas já foram importadas anteriormente para este projeto. Deseja importá-las novamente mesmo assim?
                </p>
                <div className="max-h-40 overflow-y-auto rounded-md border border-amber-200 bg-amber-50 p-2 space-y-1">
                  {duplicateNotas.map((n) => (
                    <div key={n.id} className="text-xs text-amber-900 flex items-center justify-between">
                      <span className="font-medium">{buildNfLabel(n.nota)}</span>
                      <span className="text-amber-700 truncate ml-2">{n.nota.fornecedor.nome}</span>
                    </div>
                  ))}
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              const dupIds = new Set(duplicateNotas.map(n => n.id));
              setNotas(prev => prev.filter(n => !dupIds.has(n.id)));
              setDuplicateDialogOpen(false);
              setDuplicateNotas([]);
            }}>
              Cancelar (remover duplicadas)
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { setDuplicateDialogOpen(false); setDuplicateNotas([]); }}
              className="bg-[#E07B39] hover:bg-[#c96a2e] text-white"
            >
              Importar mesmo assim
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}