import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, FileText, Calendar, Truck, Plus } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/format';

export default function NotaPreviewCard({ nota, onRemove, fasesObra, onItemFaseChange, detalhamentos, onItemDetalhamentoChange, onNovaFase, onNovoDetalhamento }) {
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
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Valor Total</p>
          <p className="font-bold text-sm text-[#1B3A5C]">{formatCurrency(nota.valorTotal)}</p>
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
                <th className="text-left font-medium px-2 py-1.5 w-40">Etapa da Obra</th>
                <th className="text-left font-medium px-2 py-1.5 w-44">Detalhamento</th>
              </tr>
            </thead>
            <tbody>
              {nota.itens.map((item, i) => {
                const dets = (detalhamentos || []).filter(d => d.fase_obra_id === item.fase_obra_id);
                return (
                  <tr key={i} className="border-t">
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
                      <Select
                        value={item.fase_obra_id || 'none'}
                        onValueChange={(v) => {
                          onItemFaseChange(i, v === 'none' ? '' : v);
                          onItemDetalhamentoChange && onItemDetalhamentoChange(i, '');
                        }}
                      >
                        <SelectTrigger className="h-7 text-xs"><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">—</SelectItem>
                          {[...fasesObra].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')).map((f) => (
                            <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-2 py-1.5">
                      <Select
                        value={item.detalhamento_id || 'none'}
                        onValueChange={(v) => onItemDetalhamentoChange && onItemDetalhamentoChange(i, v === 'none' ? '' : v)}
                        disabled={!item.fase_obra_id}
                      >
                        <SelectTrigger className="h-7 text-xs"><SelectValue placeholder={item.fase_obra_id ? 'Selecionar...' : 'Selecione a etapa'} /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">—</SelectItem>
                          {[...dets].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')).map((d) => (
                            <SelectItem key={d.id} value={d.id}>{d.nome}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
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