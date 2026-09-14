import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Trash2, FileText, Calendar, Truck, Plus, AlertTriangle, Receipt } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/format';
import SearchableSelect from '@/components/orcamento/SearchableSelect';

export default function NotaPreviewCard({ nota, notaId, onRemove, fasesObra, onItemFaseChange, detalhamentos, onItemDetalhamentoChange, onApplyDetalhamentoToAll, onNovaFase, onNovoDetalhamento }) {
  return (
    <Card className="p-4 space-y-3">
      {/* Cabeçalho da nota */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-muted-foreground" />
            <span className="font-semibold text-sm">
              NF {nota.numero}{nota.serie && ` / Série ${nota.serie}`}
            </span>
            <Badge variant="outline" className="text-xs">
              {nota.itens.length} {nota.itens.length === 1 ? 'item' : 'itens'}
            </Badge>
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Calendar className="w-3 h-3" />
            <span>{formatDate(nota.dataEmissao)}</span>
          </div>
        </div>
        <div className="text-right space-y-1">
          <div>
            <p className="text-xs text-muted-foreground">Valor Total</p>
            <p className="font-bold text-sm text-[#1B3A5C]">{formatCurrency(nota.valorTotal)}</p>
          </div>
          {nota.valorCreditoICMS > 0 ? (
            <div className="flex items-center gap-1 justify-end">
              <Receipt className="w-3 h-3 text-green-600" />
              <span className="text-xs text-green-600 font-medium">Crédito ICMS: {formatCurrency(nota.valorCreditoICMS)}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1 justify-end">
              <AlertTriangle className="w-3 h-3 text-amber-500" />
              <span className="text-xs text-amber-600 font-medium">Sem crédito tributário</span>
            </div>
          )}
        </div>
      </div>

      {/* Fornecedor */}
      <div className="flex items-start gap-2 bg-muted/50 rounded-md p-2.5">
        <Truck className="w-4 h-4 text-[#E07B39] mt-0.5 flex-shrink-0" />
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{nota.fornecedor.nome || 'Fornecedor não identificado'}</p>
          <p className="text-xs text-muted-foreground">
            CNPJ: {nota.fornecedor.cnpjFormatado || 'N/D'}
            {nota.fornecedor.cidade && ` · ${nota.fornecedor.cidade}/${nota.fornecedor.estado}`}
          </p>
        </div>
      </div>

      {/* Ações rápidas de cadastro */}
      {(onNovaFase || onNovoDetalhamento) && (
        <div className="flex items-center gap-3 text-xs">
          {onNovaFase && (
            <button type="button" onClick={onNovaFase} className="inline-flex items-center gap-1 text-[#1B3A5C] hover:underline font-medium">
              <Plus className="w-3 h-3" /> Nova etapa
            </button>
          )}
          {onNovoDetalhamento && (
            <button type="button" onClick={onNovoDetalhamento} className="inline-flex items-center gap-1 text-[#1B3A5C] hover:underline font-medium">
              <Plus className="w-3 h-3" /> Novo detalhamento
            </button>
          )}
        </div>
      )}

      {/* Itens com seleção de fase e detalhamento */}
      <div className="border rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs min-w-[640px]">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left font-medium px-2 py-1.5">Descrição</th>
                <th className="text-right font-medium px-2 py-1.5 w-14">Qtd</th>
                <th className="text-right font-medium px-2 py-1.5 w-20">Vl. Unit.</th>
                <th className="text-right font-medium px-2 py-1.5 w-20">Total</th>
                <th className="text-left font-medium px-2 py-1.5 w-44">Detalhamento</th>
                <th className="text-left font-medium px-2 py-1.5 w-40">Etapa da Obra</th>
              </tr>
              <tr className="bg-blue-50/60 border-t">
                <td colSpan={6} className="px-2 py-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-medium text-muted-foreground whitespace-nowrap">Detalhamento p/ todos os itens:</span>
                    <div className="flex-1 max-w-xs">
                      <SearchableSelect
                        value=""
                        onValueChange={(v) => onApplyDetalhamentoToAll && onApplyDetalhamentoToAll(v || '')}
                        placeholder="Selecionar para aplicar a todos..."
                        className="h-7 text-xs"
                        options={[
                          { value: '', label: '—' },
                          ...[...(detalhamentos || [])].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')).map((d) => ({ value: d.id, label: d.nome })),
                        ]}
                      />
                    </div>
                  </div>
                </td>
              </tr>
            </thead>
            <tbody>
              {nota.itens.map((item, i) => {
                return (
                  <tr key={i} className={`border-t ${i % 2 === 0 ? 'bg-white' : 'bg-blue-50'}`}>
                    <td className="px-2 py-1.5">
                      <span className="text-muted-foreground mr-1">{item.codigo}</span>
                      {item.descricao}
                    </td>
                    <td className="text-right px-2 py-1.5 tabular-nums">
                      {item.quantidade} {item.unidade}
                    </td>
                    <td className="text-right px-2 py-1.5 tabular-nums">{formatCurrency(item.valorUnitario)}</td>
                    <td className="text-right px-2 py-1.5 tabular-nums font-medium">{formatCurrency(item.valor)}</td>
                    <td className="px-2 py-1.5">
                      <SearchableSelect
                        id={`det-${notaId}-${i}`}
                        nextFocusId={i < nota.itens.length - 1 ? `det-${notaId}-${i + 1}` : undefined}
                        value={item.detalhamento_id || ''}
                        onValueChange={(v) => onItemDetalhamentoChange && onItemDetalhamentoChange(i, v || '')}
                        placeholder="Selecionar..."
                        className="h-7 text-xs"
                        options={[
                          { value: '', label: '—' },
                          ...[...(detalhamentos || [])].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')).map((d) => ({ value: d.id, label: d.nome })),
                        ]}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <SearchableSelect
                        value={item.fase_obra_id || ''}
                        onValueChange={(v) => {
                          onItemFaseChange(i, v || '');
                          onItemDetalhamentoChange && onItemDetalhamentoChange(i, '');
                        }}
                        placeholder="Selecionar..."
                        className="h-7 text-xs"
                        options={[
                          { value: '', label: '—' },
                          ...[...fasesObra].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')).map((f) => ({ value: f.id, label: f.nome })),
                        ]}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {onRemove && (
        <div className="flex justify-end">
          <Button variant="ghost" size="sm" onClick={onRemove} className="text-destructive hover:text-destructive">
            <Trash2 className="w-3.5 h-3.5 mr-1" />
            Remover
          </Button>
        </div>
      )}
    </Card>
  );
}