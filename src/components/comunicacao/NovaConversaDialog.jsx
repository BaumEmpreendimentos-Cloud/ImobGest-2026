import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ROLE_LABELS } from '@/lib/acesso';
import { Search } from 'lucide-react';

export default function NovaConversaDialog({ open, onOpenChange, users, onCreated }) {
  const { user } = useAuth();
  const [titulo, setTitulo] = useState('');
  const [selected, setSelected] = useState([]);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setTitulo('');
      setSelected([]);
      setSearch('');
    }
  }, [open]);

  const filteredUsers = (users || []).filter(u =>
    u.id !== user.id &&
    (u.full_name || u.email || '').toLowerCase().includes(search.toLowerCase())
  );

  const toggleUser = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleSubmit = async () => {
    if (!titulo.trim() || selected.length === 0) return;
    setSaving(true);
    try {
      const participantes = [user.id, ...selected];
      const participantesNomes = [
        user.full_name || user.email,
        ...selected.map(id => {
          const u = users.find(u => u.id === id);
          return u?.full_name || u?.email || 'Usuário';
        })
      ];

      const conv = await base44.entities.Conversa.create({
        empresa_id: user.empresa_id,
        titulo: titulo.trim(),
        criado_por_id: user.id,
        criado_por_nome: user.full_name || user.email,
        participantes,
        participantes_nomes: participantesNomes,
        ultima_mensagem: 'Conversa iniciada',
        ultima_mensagem_data: new Date().toISOString()
      });

      await base44.functions.invoke('enviar-notificacao', {
        usuario_ids: selected,
        titulo: `Nova conversa: ${titulo.trim()}`,
        descricao: `${user.full_name || user.email} adicionou você a uma nova conversa`,
        conversa_id: conv.id
      });

      onCreated(conv);
    } catch (err) {
      console.error('Erro ao criar conversa:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Nova Conversa</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Título <span className="text-red-500">*</span></Label>
            <Input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex: Reunião de obra - Edifício Aurora"
            />
          </div>
          <div>
            <Label>Participantes <span className="text-red-500">*</span></Label>
            <div className="relative mb-2">
              <Search className="absolute left-2 top-2.5 w-4 h-4 text-gray-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar usuário..."
                className="pl-8"
              />
            </div>
            <div className="max-h-60 overflow-y-auto border rounded-md">
              {filteredUsers.length === 0 ? (
                <p className="text-sm text-gray-400 p-4 text-center">Nenhum usuário encontrado</p>
              ) : (
                filteredUsers.map(u => (
                  <label
                    key={u.id}
                    className="flex items-center gap-3 p-2 hover:bg-gray-50 cursor-pointer border-b last:border-0"
                  >
                    <Checkbox
                      checked={selected.includes(u.id)}
                      onCheckedChange={() => toggleUser(u.id)}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{u.full_name || u.email}</p>
                      <p className="text-xs text-gray-400">{ROLE_LABELS[u.role] || u.role}</p>
                    </div>
                  </label>
                ))
              )}
            </div>
            {selected.length > 0 && (
              <p className="text-xs text-gray-500 mt-1">{selected.length} participante(s) selecionado(s)</p>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button
            onClick={handleSubmit}
            disabled={!titulo.trim() || selected.length === 0 || saving}
          >
            {saving ? 'Criando...' : 'Iniciar Conversa'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}