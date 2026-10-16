import React from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Pencil, Trash2, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function GerenciarTiposDialog({ open, onOpenChange, tipos, onEdit, onDelete, onAdd }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Gerenciar Tipos de Lançamento</DialogTitle>
        </DialogHeader>
        <div className="space-y-2 py-2 max-h-[60vh] overflow-y-auto">
          {tipos.length === 0 && (
            <p className="text-sm text-slate-400 text-center py-6">Nenhum tipo criado ainda.</p>
          )}
          {tipos.map(t => (
            <div key={t.id || t.nome} className="flex items-center justify-between gap-2 rounded-md border border-slate-200 px-3 py-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-medium text-slate-700 truncate">{t.nome}</span>
                <Badge variant={t.natureza === 'receita' ? 'default' : 'secondary'} className="text-xs">
                  {t.natureza === 'receita' ? 'Receita' : 'Despesa'}
                </Badge>
                {t.padrao && (
                  <Badge variant="outline" className="text-xs text-slate-400">Padrão</Badge>
                )}
              </div>
              {!t.padrao && (
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="icon" onClick={() => onEdit(t)} title="Editar">
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => onDelete(t)} title="Excluir" className="text-red-500 hover:text-red-600">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-end pt-2">
          <Button onClick={onAdd} variant="outline" className="gap-2">
            <Plus className="w-4 h-4" /> Novo Tipo
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}