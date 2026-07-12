import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, FileText, Calendar, Truck } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/format';

export default function NotaPreviewCard({ nota, onRemove, fasesObra, onItemFaseChange }) {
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

      {/* Itens com seleção de fase */}
      <div className="border rounded-md overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-muted/50">
            <tr>
              <th className="text-left font-medium px-2 py-1.5">Descrição</th>
              <th className="text-right font-medium px-2 py-1.5 w-14">Qtd</th>
              <th className="text-right font-medium px-2 py-1.5 w-20">Vl. Unit.</th>
              <th className="text-right font-medium px-2 py-1.5 w-20">Total</th>
              <th className="text-left font-medium px-2 py-1.5 w-44">Fase da Obra</th>
            </tr>
          </thead>
          <tbody>
            {nota.itens.map((item, i) => (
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
                    onValueChange={(v) => onItemFaseChange(i, v === 'none' ? '' : v)}
                  >
                    <SelectTrigger className="h-7 text-xs"><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">—</SelectItem>
                      {fasesObra.map((f) => (
                        <SelectItem key={f.id} value={f.id}>{f.codigo} - {f.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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