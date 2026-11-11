import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Receipt, FileText, Download, AlertTriangle, Building2, Loader2, Eye, X } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/format';
import NotaXmlDialog from '@/components/notas/NotaXmlDialog';
import SearchableSelect from '@/components/orcamento/SearchableSelect';

export default function NotasFiscais() {
  const [loading, setLoading] = useState(true);
  const [lancamentos, setLancamentos] = useState([]);
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [projetoSel, setProjetoSel] = useState('all');
  const [notaDialog, setNotaDialog] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [lans, emps, fors] = await Promise.all([
          base44.entities.LancamentoFinanceiro.list('-created_date', 5000),
          base44.entities.Empreendimento.list('-created_date', 200),
          base44.entities.Fornecedor.list('-created_date', 500),
        ]);
        setLancamentos(lans);
        setEmpreendimentos(emps);
        setFornecedores(fors);
      } catch (e) { console.error(e); }
      setLoading(false);
    };
    loadData();
  }, []);

  // Notas importadas via XML (têm numero_nota)
  const notasImportadas = useMemo(
    () => lancamentos.filter(l => l.numero_nota && l.numero_nota.startsWith('NF')),
    [lancamentos]
  );

  // Filtrar por projeto
  const notasFiltradas = useMemo(
    () => projetoSel === 'all' ? notasImportadas : notasImportadas.filter(l => l.empreendimento_id === projetoSel),
    [notasImportadas, projetoSel]
  );

  // Créditos acumulados por projeto
  const creditosPorProjeto = useMemo(() => {
    const map = {};
    notasImportadas.forEach(l => {
      const eid = l.empreendimento_id || 'sem_projeto';
      if (!map[eid]) map[eid] = { credito: 0, notas: 0, semCredito: 0 };
      map[eid].credito += l.valor_credito_icms || 0;
      map[eid].notas++;
      if (!(l.valor_credito_icms > 0)) map[eid].semCredito++;
    });
    return map;
  }, [notasImportadas]);

  const empName = (eid) => empreendimentos.find(e => e.id === eid)?.nome || 'Sem projeto';
  const fornName = (fid) => fornecedores.find(f => f.id === fid)?.nome || '—';

  const totalCredito = useMemo(
    () => notasFiltradas.reduce((s, l) => s + (l.valor_credito_icms || 0), 0),
    [notasFiltradas]
  );
  const totalSemCredito = useMemo(
    () => notasFiltradas.filter(l => !(l.valor_credito_icms > 0)).length,
    [notasFiltradas]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full py-20">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#1B3A5C]">Notas Fiscais e Créditos Tributários</h1>
          <p className="text-sm text-muted-foreground mt-1">Visualize as notas importadas e o controle de créditos de ICMS por projeto</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 bg-white rounded-xl border border-slate-200 p-3">
        <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
          <Building2 className="w-3.5 h-3.5 text-[#E07B39]" /> Filtrar por projeto
        </span>
        <SearchableSelect
          value={projetoSel}
          onValueChange={setProjetoSel}
          options={[
            { value: 'all', label: 'Todos os projetos' },
            ...empreendimentos.map((emp) => ({ value: emp.id, label: emp.nome })),
          ]}
          placeholder="Projeto"
          className="w-64"
        />
        {projetoSel !== 'all' && (
          <Button variant="ghost" size="sm" className="text-slate-500" onClick={() => setProjetoSel('all')}>
            <X className="w-4 h-4 mr-1" /> Limpar
          </Button>
        )}
        <span className="text-xs text-slate-400 ml-auto">
          {notasFiltradas.length} nota(s) encontrada(s)
        </span>
      </div>

      {/* Resumo de créditos por projeto */}
      {projetoSel === 'all' && Object.keys(creditosPorProjeto).length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-700">Créditos Tributários Acumulados por Projeto</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.entries(creditosPorProjeto).map(([eid, dados]) => (
              <Card key={eid} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#E07B39]/10 flex items-center justify-center flex-shrink-0">
                      <Building2 className="w-4 h-4 text-[#E07B39]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-700 truncate">{empName(eid)}</p>
                      <p className="text-xs text-slate-400">{dados.notas} nota(s) importada(s)</p>
                    </div>
                  </div>
                </div>
                <div className="mt-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Receipt className="w-3 h-3 text-green-600" /> Crédito ICMS acumulado
                    </span>
                    <span className="text-sm font-bold text-green-600">{formatCurrency(dados.credito)}</span>
                  </div>
                  {dados.semCredito > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-amber-600 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Sem crédito
                      </span>
                      <span className="text-xs text-amber-600 font-medium">{dados.semCredito} nota(s)</span>
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Resumo do projeto selecionado */}
      {projetoSel !== 'all' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Card className="p-4">
            <p className="text-xs text-slate-400">Notas importadas</p>
            <p className="text-xl font-bold text-slate-700">{notasFiltradas.length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-400 flex items-center gap-1"><Receipt className="w-3 h-3 text-green-600" /> Crédito ICMS acumulado</p>
            <p className="text-xl font-bold text-green-600">{formatCurrency(totalCredito)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-400 flex items-center gap-1"><AlertTriangle className="w-3 h-3 text-amber-500" /> Notas sem crédito</p>
            <p className="text-xl font-bold text-amber-600">{totalSemCredito}</p>
          </Card>
        </div>
      )}

      {/* Tabela de notas */}
      <Card className="overflow-hidden">
        <div className="px-4 py-3 border-b">
          <h2 className="text-sm font-semibold text-slate-700">Notas Fiscais Importadas ({notasFiltradas.length})</h2>
        </div>
        {notasFiltradas.length === 0 ? (
          <div className="px-4 py-12 text-center text-sm text-slate-400">
            <FileText className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            Nenhuma nota fiscal importada {projetoSel !== 'all' ? 'neste projeto' : ''}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="text-left px-4 py-2 font-medium">Nota</th>
                  <th className="text-left px-4 py-2 font-medium">Fornecedor</th>
                  <th className="text-left px-4 py-2 font-medium">Projeto</th>
                  <th className="text-right px-4 py-2 font-medium">Valor</th>
                  <th className="text-right px-4 py-2 font-medium">Crédito ICMS</th>
                  <th className="text-left px-4 py-2 font-medium">Data</th>
                  <th className="text-center px-4 py-2 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {notasFiltradas.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-2.5 font-medium text-slate-700">{l.numero_nota}</td>
                    <td className="px-4 py-2.5 text-slate-600 truncate max-w-[180px]">{fornName(l.fornecedor_id)}</td>
                    <td className="px-4 py-2.5 text-slate-600 truncate max-w-[160px]">{empName(l.empreendimento_id)}</td>
                    <td className="px-4 py-2.5 text-right text-slate-700 tabular-nums">{formatCurrency(l.valor)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {l.valor_credito_icms > 0 ? (
                        <span className="text-green-600 font-medium">{formatCurrency(l.valor_credito_icms)}</span>
                      ) : (
                        <span className="text-amber-500 text-xs flex items-center justify-end gap-1">
                          <AlertTriangle className="w-3 h-3" /> Sem crédito
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500 text-xs">{formatDate(l.data_vencimento)}</td>
                    <td className="px-4 py-2.5 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => setNotaDialog({ lancamento: l, fornecedorNome: fornName(l.fornecedor_id), empNome: empName(l.empreendimento_id) })}
                          title="Ver nota fiscal"
                        >
                          <Eye className="w-4 h-4 text-slate-500" />
                        </Button>
                        {l.xml_file_uri && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={async () => {
                              try {
                                const res = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: l.xml_file_uri });
                                if (res?.signed_url) {
                                  window.open(res.signed_url, '_blank');
                                }
                              } catch (e) {
                                alert('Erro ao baixar XML: ' + (e.message || 'desconhecido'));
                              }
                            }}
                            title="Baixar XML"
                          >
                            <Download className="w-4 h-4 text-slate-500" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {notaDialog && (
        <NotaXmlDialog
          open={!!notaDialog}
          onOpenChange={(v) => !v && setNotaDialog(null)}
          lancamento={notaDialog.lancamento}
          fornecedorNome={notaDialog.fornecedorNome}
          empNome={notaDialog.empNome}
        />
      )}
    </div>
  );
}