import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { exibirNotificacao } from '@/lib/pushSite';

export default function EscutaPushAgenda() {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user?.id) return;
    const unsubscribe = base44.entities.Notificacao.subscribe((event) => {
      if (event.type !== 'create' || !event.data) return;
      if (!event.data.evento_id) return;
      if (event.data.usuario_id && event.data.usuario_id !== user.id) return;

      const notificacao = exibirNotificacao(
        event.data.titulo || 'Agenda',
        event.data.descricao || ''
      );
      if (notificacao) {
        notificacao.onclick = () => {
          window.focus();
          navigate('/agenda');
          notificacao.close();
        };
      }
    });
    return unsubscribe;
  }, [user?.id, navigate]);

  return null;
}