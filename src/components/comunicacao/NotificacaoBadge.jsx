import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

export default function NotificacaoBadge() {
  const { user } = useAuth();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!user?.id) return;
    const load = async () => {
      try {
        const notifs = await base44.entities.Notificacao.filter(
          { lida: false, evento_id: { $exists: false } },
          '-data',
          50
        );
        setCount(notifs.length);
      } catch {
        // silent
      }
    };
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;
    const unsubscribe = base44.entities.Notificacao.subscribe((event) => {
      if (event.type === 'create') {
        setCount(prev => prev + 1);
      } else if (event.type === 'update' && event.data?.lida) {
        setCount(prev => Math.max(0, prev - 1));
      } else if (event.type === 'delete') {
        setCount(prev => Math.max(0, prev - 1));
      }
    });
    return unsubscribe;
  }, [user?.id]);

  if (count === 0) return null;
  return (
    <span className="bg-red-500 text-white text-[10px] font-bold rounded-full px-1.5 min-w-[18px] h-[18px] flex items-center justify-center flex-shrink-0">
      {count > 99 ? '99+' : count}
    </span>
  );
}