import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, Plus, ListTree, Layers, Search } from 'lucide-react';
import { statusLabels } from '@/lib/format';
import DetalhamentoRow from './DetalhamentoRow';

export default function EtapaEditor({ etapa, fases, detalhamentos, categorias = [], onEtapaSave, onDetalhamentoSave, onDetalhamentoDelete, onDetalhamentoAdd }) {
  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState('');
  const [ativa, setAtiva] = useState(true);
  const [novoNome, setNovoNome] = useState('');
  const [novoTipo, setNovoTipo] = useState('Despesa');
  const [buscaDet, setBuscaDet] = useState('');

  useEffect(() => {
    if (etapa) {
      setNome(etapa.nome);
      setCategoria(etapa.categoria || '');
      setAtiva(etapa.ativa !== false);
    }
  }, [etapa?.id]);

  if (!etapa) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400 h-full flex flex-col items-center justify-center">
        <Layers className="w-10 h-10 mb-3 text-slate-300" />
        <p className="text-sm">Selecione uma etapa à esquerda para editar seus insumos.</p>
      </div>
    );
  }

  const dets = detalhamentos
    .filter((d) => d.fase_obra_id === etapa.id)
    .sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
  const detsFiltrados = buscaDet.trim()
    ? dets.filter((d) => (d.nome || '').toLowerCase().includes(buscaDet.trim().toLowerCase()))
    : dets;

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col h-full">
      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/60">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs font-semibold text-[#1B3A5C] bg-[#1B3A5C]/10 px-2 py-0.5 rounded-full">Etapa {etapa.codigo}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto_auto] gap-2 items-end">
          <div>
            <Label className="text-xs text-slate-500">Nome da Etapa</Label>
            <Input value={nome} onChange={(e) => setNome(e.target.value)} className="h-9" />
          </div>
          <div>
            <Label className="text-xs text-slate-500">Categoria</Label>
            <Select value={categoria} onValueChange={setCategoria}>
              <SelectTrigger className="h-9"><SelectValue placeholder="Selecionar..." /></SelectTrigger>
              <SelectContent>
                {categorias.filter(c => c.ativo !== false).map(c => <SelectItem key={c.id || c.nome} value={c.nome}>{statusLabels[c.nome] || c.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <label className="flex items-center gap-2 text-sm h-9 px-2">
            <Switch checked={ativa} onCheckedChange={setAtiva} />
            <span className="text-slate-600 text-xs">Ativa</span>
          </label>
          <Button onClick={() => onEtapaSave(etapa, { nome, ativa, categoria })} className="bg-[#1B3A5C] hover:bg-[#15293f] text-white h-9">
            <Save className="w-4 h-4 mr-1" /> Salvar
          </Button>
        </div>
      </div>

      <div className="p-4 flex-1 overflow-auto">
        <div className="flex items-center gap-2 mb-3">
          <ListTree className="w-4 h-4 text-[#E07B39]" />
          <h3 className="text-sm font-semibold text-slate-700">Insumos ({dets.length})</h3>
          <div className="relative flex-1 max-w-xs ml-auto">
            <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <Input value={buscaDet} onChange={(e) => setBuscaDet(e.target.value)} placeholder="Buscar insumo..." className="pl-8 h-8 text-sm" />
          </div>
        </div>
        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="text-left px-3 py-2 font-medium">Nome</th>
                <th className="text-left px-3 py-2 w-44 font-medium">Etapa</th>
                <th className="text-left px-3 py-2 w-32 font-medium">Tipo</th>
                <th className="text-center px-3 py-2 w-20 font-medium">Ativo</th>
                <th className="text-right px-3 py-2 w-24 font-medium">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {detsFiltrados.map((d) => (
                <DetalhamentoRow key={d.id} detalhamento={d} fases={fases} onSave={onDetalhamentoSave} onDelete={onDetalhamentoDelete} />
              ))}
              {detsFiltrados.length === 0 && (
                <tr><td colSpan={5} className="px-3 py-4 text-center text-slate-400 text-sm">{dets.length === 0 ? 'Nenhum insumo cadastrado.' : 'Nenhum insumo encontrado.'}</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-3 grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-2">
          <Input
            placeholder="Novo insumo..."
            value={novoNome}
            onChange={(e) => setNovoNome(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (novoNome.trim()) { onDetalhamentoAdd(etapa, novoNome.trim(), novoTipo); setNovoNome(''); } } }}
            className="h-9"
          />
          <Select value={novoTipo} onValueChange={setNovoTipo}>
            <SelectTrigger className="h-9 w-full sm:w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Despesa">Despesa</SelectItem>
              <SelectItem value="Receita">Receita</SelectItem>
            </SelectContent>
          </Select>
          <Button
            onClick={() => { if (novoNome.trim()) { onDetalhamentoAdd(etapa, novoNome.trim(), novoTipo); setNovoNome(''); } }}
            className="bg-[#E07B39] hover:bg-[#c96a2e] text-white h-9"
          >
            <Plus className="w-4 h-4 mr-1" /> Adicionar
          </Button>
        </div>
      </div>
    </div>
  );
}