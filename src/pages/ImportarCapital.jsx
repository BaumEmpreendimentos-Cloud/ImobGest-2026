import React, { useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { formatCurrency } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Upload, Download, FileSpreadsheet, AlertTriangle, CheckCircle2, ListChecks, FileUp,
} from 'lucide-react';
import {
  parseCSV, mapRawRow, validateRow, buildTemplateCSV, XLSX_SCHEMA,
} from '@/lib/importCapital';

const PASSOS = [
  'Baixe a planilha modelo e abra no Excel (ou editor compatível).',
  'Preencha uma linha para cada snapshot de capital (data de referência). Campos obrigatórios: Data, Saldo em Conta, Renda Fixa e Renda Variável.',
  'A Data deve estar no formato dd/mm/aaaa (ex.: 01/01/2026).',
  'Os valores monetários aceitam formato brasileiro (ex.: 250.000,00).',
  'Comentário é opcional e fica registrado no histórico.',
  'Salve o arquivo em formato CSV (no Excel: Salvar como → CSV). Também aceitamos .xlsx.',
  'Envie o arquivo, revise o relatório de erros, corrija as linhas rejeitadas e reenvie, depois confirme a importação dos registros válidos.',
];

const CUIDADOS = [
  'Não altere nem remova os cabeçalhos da primeira linha.',
  'Uma linha = um snapshot de capital para uma data de referência.',
  'Linhas com erro NÃO serão importadas; corrija e reenvie.',
];

export default function ImportarCapital() {
  const { user } = useAuth();
  const empresaId = user?.empresa_id;
  const [processing, setProcessing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);
  const [done, setDone] = useState(null);
  const [fileName, setFileName] = useState('');

  const baixarModelo = () => {
    const blob = new Blob([buildTemplateCSV()], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'modelo_importacao_capital.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const processFile = async (file) => {
    if (!file) return;
    setProcessing(true);
    setResult(null);
    setDone(null);
    setFileName(file.name);
    try {
      let rawRows = [];
      const name = file.name.toLowerCase();
      if (name.endsWith('.csv') || name.endsWith('.txt')) {
        const text = await file.text();
        const rows = parseCSV(text);
        if (rows.length < 2) { alert('Arquivo vazio ou sem dados.'); setProcessing(false); return; }
        const headers = rows[0];
        rawRows = rows.slice(1).map((r) => {
          const obj = {};
          headers.forEach((h, i) => { obj[h] = r[i]; });
          return mapRawRow(obj);
        });
      } else if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
        const up = await base44.integrations.Core.UploadFile({ file });
        const res = await base44.integrations.Core.ExtractDataFromUploadedFile({
          file_url: up.file_url,
          json_schema: XLSX_SCHEMA,
        });
        let arr = [];
        if (Array.isArray(res.output)) arr = res.output;
        else if (res.output && Array.isArray(res.output.capitais)) arr = res.output.capitais;
        else if (res.output && typeof res.output === 'object') {
          const maybe = Object.values(res.output).find((v) => Array.isArray(v));
          arr = Array.isArray(maybe) ? maybe : [];
        }
        rawRows = arr.map((r) => mapRawRow(r));
      } else {
        alert('Formato não suportado. Envie um arquivo .csv ou .xlsx.');
        setProcessing(false);
        return;
      }

      const valid = [];
      const errors = [];
      rawRows.forEach((fr, idx) => {
        const line = idx + 2;
        const { data, errors: errs } = validateRow(fr);
        if (errs.length) errors.push({ line, nome: fr.data_referencia || '?', errors: errs });
        else valid.push({ ...data, empresa_id: empresaId || undefined });
      });
      setResult({ valid, errors, total: rawRows.length });
    } catch (e) {
      console.error(e);
      alert('Erro ao processar o arquivo: ' + (e.message || e));
    } finally {
      setProcessing(false);
    }
  };

  const confirmarImportacao = async () => {
    if (!result || !result.valid.length) return;
    setImporting(true);
    let ok = 0;
    const fail = [];
    const chunkSize = 500;
    try {
      for (let i = 0; i < result.valid.length; i += chunkSize) {
        const chunk = result.valid.slice(i, i + chunkSize);
        try {
          await base44.entities.CapitalReal.bulkCreate(chunk);
          ok += chunk.length;
        } catch (e) {
          fail.push({ indice: i, mensagem: e.message || String(e) });
        }
      }
      setDone({ ok, fail });
    } catch (e) {
      alert('Erro na importação: ' + (e.message || e));
    } finally {
      setImporting(false);
    }
  };

  const limpar = () => {
    setResult(null);
    setDone(null);
    setFileName('');
  };

  return (
    <div className="p-6 lg:p-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-lg bg-[#1B3A5C] flex items-center justify-center">
          <FileSpreadsheet className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Importar Capital (Fluxo de Caixa Real)</h1>
          <p className="text-slate-500 text-sm">Importe o histórico de snapshots de capital via planilha (CSV/XLSX)</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-6">
        <h2 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2"><ListChecks className="w-4 h-4 text-[#E07B39]" /> Passo a passo</h2>
        <ol className="space-y-2 list-decimal list-inside text-sm text-slate-600">
          {PASSOS.map((p, i) => <li key={i}>{p}</li>)}
        </ol>
        <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-100">
          <p className="text-xs font-semibold text-red-700 mb-1">Cuidados necessários:</p>
          <ul className="space-y-1 list-disc list-inside text-xs text-red-700">
            {CUIDADOS.map((c, i) => <li key={i}>{c}</li>)}
          </ul>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-1">1. Planilha modelo</h3>
          <p className="text-xs text-slate-500 mb-3">Baixe o modelo (CSV) já com os cabeçalhos corretos e exemplos.</p>
          <Button onClick={baixarModelo} variant="outline" className="border-[#1B3A5C] text-[#1B3A5C] hover:bg-[#1B3A5C] hover:text-white">
            <Download className="w-4 h-4 mr-1" /> Baixar planilha modelo
          </Button>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-1">2. Enviar planilha preenchida</h3>
          <p className="text-xs text-slate-500 mb-3">Selecione o arquivo .csv (ou .xlsx) preenchido para validar e importar.</p>
          <Label className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#E07B39] hover:bg-[#c96a2e] text-white text-sm cursor-pointer">
            <FileUp className="w-4 h-4" /> Selecionar arquivo
            <input
              type="file"
              accept=".csv,.txt,.xlsx,.xls"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) processFile(f); e.target.value = ''; }}
            />
          </Label>
          {fileName && <p className="text-xs text-slate-400 mt-2">Arquivo: {fileName}</p>}
        </div>
      </div>

      {processing && (
        <div className="flex items-center justify-center py-10">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" />
          <span className="ml-3 text-sm text-slate-500">Processando planilha...</span>
        </div>
      )}

      {result && !processing && (
        <div className="space-y-4">
          {done ? (
            <div className={`p-4 rounded-lg border flex items-start gap-3 ${done.fail.length ? 'bg-amber-50 border-amber-200' : 'bg-green-50 border-green-200'}`}>
              <CheckCircle2 className={`w-5 h-5 mt-0.5 flex-shrink-0 ${done.fail.length ? 'text-amber-600' : 'text-green-600'}`} />
              <div className="text-sm">
                <p className="font-semibold text-slate-800">Importação concluída</p>
                <p className="text-slate-600">{done.ok} snapshot(s) de capital importado(s) com sucesso.</p>
                {done.fail.length > 0 && (
                  <p className="text-amber-700 mt-1">{done.fail.length} lote(s) com falha: {done.fail.map((f) => f.mensagem).join(' · ')}</p>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <p className="text-xs text-slate-400">Linhas lidas</p>
                  <p className="text-xl font-bold text-slate-700">{result.total}</p>
                </div>
                <div className="bg-white rounded-xl border border-green-200 p-4">
                  <p className="text-xs text-slate-400">Válidas</p>
                  <p className="text-xl font-bold text-green-600">{result.valid.length}</p>
                </div>
                <div className="bg-white rounded-xl border border-red-200 p-4">
                  <p className="text-xs text-slate-400">Com erro</p>
                  <p className="text-xl font-bold text-red-600">{result.errors.length}</p>
                </div>
              </div>

              {result.errors.length > 0 && (
                <div className="bg-white rounded-xl border border-red-200 overflow-hidden">
                  <div className="px-4 py-3 bg-red-50 border-b border-red-100 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                    <h3 className="text-sm font-semibold text-red-700">Relatório de erros ({result.errors.length})</h3>
                  </div>
                  <div className="overflow-x-auto max-h-72 overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-slate-500 text-xs uppercase sticky top-0">
                        <tr>
                          <th className="text-left px-3 py-2">Linha</th>
                          <th className="text-left px-3 py-2">Data</th>
                          <th className="text-left px-3 py-2">Erros</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {result.errors.map((e, i) => (
                          <tr key={i} className="hover:bg-slate-50">
                            <td className="px-3 py-2 font-medium text-slate-700">{e.line}</td>
                            <td className="px-3 py-2 text-slate-600">{e.nome}</td>
                            <td className="px-3 py-2 text-red-600 text-xs">{e.errors.join(' · ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {result.valid.length > 0 && (
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-100">
                    <h3 className="text-sm font-semibold text-slate-700">Prévia dos registros válidos ({result.valid.length})</h3>
                  </div>
                  <div className="overflow-x-auto max-h-72 overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-slate-500 text-xs uppercase sticky top-0">
                        <tr>
                          <th className="text-left px-3 py-2">Data</th>
                          <th className="text-right px-3 py-2">Conta</th>
                          <th className="text-right px-3 py-2">R. Fixa</th>
                          <th className="text-right px-3 py-2">R. Variável</th>
                          <th className="text-left px-3 py-2">Comentário</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {result.valid.slice(0, 200).map((v, i) => (
                          <tr key={i} className="hover:bg-slate-50">
                            <td className="px-3 py-2 text-slate-700 font-medium">{v.data_referencia}</td>
                            <td className="px-3 py-2 text-right text-slate-600 tabular-nums">{formatCurrency(v.saldo_conta)}</td>
                            <td className="px-3 py-2 text-right text-slate-600 tabular-nums">{formatCurrency(v.saldo_renda_fixa)}</td>
                            <td className="px-3 py-2 text-right text-slate-600 tabular-nums">{formatCurrency(v.saldo_renda_variavel)}</td>
                            <td className="px-3 py-2 text-slate-500 max-w-[200px] truncate">{v.comentario || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {result.valid.length > 200 && <p className="text-xs text-slate-400 px-3 py-2">Exibindo as primeiras 200 de {result.valid.length} linhas válidas.</p>}
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Button onClick={confirmarImportacao} disabled={importing || result.valid.length === 0} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
                  {importing ? 'Importando...' : <><Upload className="w-4 h-4 mr-1" /> Confirmar importação ({result.valid.length})</>}
                </Button>
                <Button variant="outline" onClick={limpar}>Limpar</Button>
              </div>
            </>
          )}

          {done && <Button variant="outline" onClick={limpar}>Nova importação</Button>}
        </div>
      )}
    </div>
  );
}