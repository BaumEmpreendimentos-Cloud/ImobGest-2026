import React, { useState, useEffect, useRef, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import NovaConversaDialog from '@/components/comunicacao/NovaConversaDialog';
import { MessageSquare, Send, ArrowLeft, Users, Plus } from 'lucide-react';
import moment from 'moment';

const formatTime = (dateStr) => {
  if (!dateStr) return '';
  const m = moment(dateStr);
  if (m.isSame(moment(), 'day')) return m.format('HH:mm');
  if (m.isSame(moment(), 'week')) return m.format('ddd HH:mm');
  return m.format('DD/MM HH:mm');
};

export default function Comunicacao() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selectedConversa, setSelectedConversa] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [novaConversaOpen, setNovaConversaOpen] = useState(false);
  const [users, setUsers] = useState([]);
  const messagesEndRef = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      const all = await base44.entities.Conversa.list('-updated_date', 200);
      const mine = all.filter(c => c.participantes?.includes(user.id));
      setConversations(mine);
    } catch (err) {
      console.error('Erro ao carregar conversas:', err);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  const loadUsers = useCallback(async () => {
    try {
      const resp = await base44.functions.invoke('listar-usuarios-empresa');
      setUsers(resp.data?.users || []);
    } catch (err) {
      console.error('Erro ao carregar usuários:', err);
    }
  }, []);

  useEffect(() => {
    if (user?.id) {
      loadConversations();
      loadUsers();
    }
  }, [user?.id, loadConversations, loadUsers]);

  const openConversa = async (conv) => {
    setSelectedConversa(conv);
    setLoadingMsgs(true);
    setMessages([]);
    try {
      const msgs = await base44.entities.Mensagem.filter({ conversa_id: conv.id }, 'data_envio', 200);
      setMessages(msgs);
      await base44.entities.Notificacao.updateMany(
        { conversa_id: conv.id, lida: false },
        { $set: { lida: true } }
      );
    } catch (err) {
      console.error('Erro ao carregar mensagens:', err);
    } finally {
      setLoadingMsgs(false);
    }
  };

  useEffect(() => {
    if (!selectedConversa) return;
    const unsubscribe = base44.entities.Mensagem.subscribe((event) => {
      if (event.data?.conversa_id === selectedConversa.id && event.type === 'create') {
        setMessages(prev => {
          if (prev.some(m => m.id === event.data.id)) return prev;
          return [...prev, event.data];
        });
      }
    });
    return unsubscribe;
  }, [selectedConversa?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedConversa) return;
    const text = newMessage.trim();
    setNewMessage('');
    setSending(true);
    try {
      const msg = await base44.entities.Mensagem.create({
        empresa_id: user.empresa_id,
        conversa_id: selectedConversa.id,
        remetente_id: user.id,
        remetente_nome: user.full_name || user.email,
        texto: text,
        data_envio: new Date().toISOString(),
        participantes: selectedConversa.participantes || []
      });
      setMessages(prev => {
        if (prev.some(m => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      const now = new Date().toISOString();
      await base44.entities.Conversa.update(selectedConversa.id, {
        ultima_mensagem: text.substring(0, 100),
        ultima_mensagem_data: now
      });
      setConversations(prev => prev.map(c =>
        c.id === selectedConversa.id
          ? { ...c, ultima_mensagem: text.substring(0, 100), ultima_mensagem_data: now }
          : c
      ));
      const otherIds = (selectedConversa.participantes || []).filter(id => id !== user.id);
      if (otherIds.length > 0) {
        await base44.functions.invoke('enviar-notificacao', {
          usuario_ids: otherIds,
          titulo: `Nova mensagem: ${selectedConversa.titulo}`,
          descricao: `${user.full_name || user.email}: ${text.substring(0, 100)}`,
          conversa_id: selectedConversa.id
        });
      }
    } catch (err) {
      console.error('Erro ao enviar mensagem:', err);
    } finally {
      setSending(false);
    }
  };

  const handleConversaCreated = (conv) => {
    setConversations(prev => [conv, ...prev]);
    setNovaConversaOpen(false);
    openConversa(conv);
  };

  return (
    <div className="flex h-full">
      {/* Conversation list */}
      <div className={cn(
        "w-full md:w-80 border-r border-slate-200 flex flex-col bg-white",
        selectedConversa && "hidden md:flex"
      )}>
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-semibold text-slate-800 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-[#E07B39]" />
            Conversas
          </h2>
          <Button size="sm" onClick={() => setNovaConversaOpen(true)}>
            <Plus className="w-4 h-4" />
            Nova
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-6 h-6 border-2 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <MessageSquare className="w-10 h-10 text-slate-300 mb-2" />
              <p className="text-sm text-slate-400">Nenhuma conversa ainda.</p>
              <p className="text-xs text-slate-400 mt-1">Clique em "Nova" para iniciar.</p>
            </div>
          ) : (
            conversations.map(conv => (
              <button
                key={conv.id}
                onClick={() => openConversa(conv)}
                className={cn(
                  "w-full text-left p-3 border-b border-slate-100 hover:bg-slate-50 transition-colors",
                  selectedConversa?.id === conv.id && "bg-orange-50"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-sm text-slate-800 truncate flex-1">{conv.titulo}</p>
                  <span className="text-[10px] text-slate-400 flex-shrink-0">
                    {formatTime(conv.ultima_mensagem_data)}
                  </span>
                </div>
                <p className="text-xs text-slate-500 truncate mt-0.5">{conv.ultima_mensagem || 'Sem mensagens'}</p>
                <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-400">
                  <Users className="w-3 h-3" />
                  {conv.participantes_nomes?.length || conv.participantes?.length || 0} participantes
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Message view */}
      <div className={cn(
        "flex-1 flex flex-col bg-slate-50",
        !selectedConversa && "hidden md:flex"
      )}>
        {selectedConversa ? (
          <>
            <div className="p-3 border-b border-slate-200 bg-white flex items-center gap-3">
              <button
                onClick={() => setSelectedConversa(null)}
                className="md:hidden text-slate-600 p-1"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-slate-800 truncate">{selectedConversa.titulo}</h3>
                <p className="text-xs text-slate-400 truncate">
                  {selectedConversa.participantes_nomes?.join(' · ') || `${selectedConversa.participantes?.length || 0} participantes`}
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {loadingMsgs ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-6 h-6 border-2 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <MessageSquare className="w-10 h-10 text-slate-300 mb-2" />
                  <p className="text-sm text-slate-400">Nenhuma mensagem ainda.</p>
                  <p className="text-xs text-slate-400 mt-1">Seja o primeiro a enviar.</p>
                </div>
              ) : (
                messages.map(msg => {
                  const isMine = msg.remetente_id === user.id;
                  return (
                    <div key={msg.id} className={cn("flex", isMine ? "justify-end" : "justify-start")}>
                      <div className={cn(
                        "max-w-[75%] rounded-lg px-3 py-2",
                        isMine
                          ? "bg-[#E07B39] text-white rounded-br-sm"
                          : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm"
                      )}>
                        {!isMine && (
                          <p className="text-xs font-semibold text-[#1B3A5C] mb-0.5">{msg.remetente_nome}</p>
                        )}
                        <p className="text-sm whitespace-pre-wrap break-words">{msg.texto}</p>
                        <p className={cn("text-[10px] mt-0.5", isMine ? "text-white/60" : "text-slate-400")}>
                          {formatTime(msg.data_envio)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={sendMessage} className="p-3 border-t border-slate-200 bg-white flex items-center gap-2">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Digite sua mensagem..."
                disabled={sending}
                className="flex-1"
              />
              <Button type="submit" size="icon" disabled={!newMessage.trim() || sending}>
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
            <MessageSquare className="w-12 h-12 text-slate-300 mb-2" />
            <p className="text-sm">Selecione uma conversa</p>
          </div>
        )}
      </div>

      <NovaConversaDialog
        open={novaConversaOpen}
        onOpenChange={setNovaConversaOpen}
        users={users}
        onCreated={handleConversaCreated}
      />
    </div>
  );
}