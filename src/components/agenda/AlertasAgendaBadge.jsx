import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

export default function AlertasAgendaBadge() {
  const { user } = useAuth();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!user?.id) return;
    let ativo = true;

    const load = async () => {
      try {
        const total = await base44.entities.Notificacao.count({
          lida: false,
          evento_id: { $exists: true },
        });
        if (ativo) setCount(Number(total) || 0);
      } catch (e) {
        if (ativo) setCount(0);
      }
    };

    load();
    const unsubscribe = base44.entities.Notificacao.subscribe(() => {
      load();
    });

    return () => {
      ativo = false;
      unsubscribe();
    };
  }, [user?.id]);

  if (!count) return null;

  return (
    <span className="bg-red-500 text-white text-[10px] font-bold rounded-full px-1.5 min-w-[18px] h-[18px] flex items-center justify-center flex-shrink-0">
      {count > 9 ? '9+' : count}
    </span>
  );
}