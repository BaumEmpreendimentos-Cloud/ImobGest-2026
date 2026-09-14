import { useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

const TIMEOUT_MS = 10 * 60 * 1000; // 10 minutos de inatividade
const EVENTS = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart', 'wheel'];

export default function InactivityTimer() {
  const timer = useRef(null);
  const { user } = useAuth();

  useEffect(() => {
    // Gestor de Suporte (admin) não sofre timeout por inatividade
    if (user?.role === 'admin') return;

    const efetuarLogout = () => {
      clearTimeout(timer.current);
      localStorage.removeItem('base44_access_token');
      localStorage.removeItem('token');
      localStorage.removeItem('base44_session_heartbeat');
      const url = `${window.location.origin}/login?expirado=1`;
      base44.auth.logout(url);
    };
    const reset = () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(efetuarLogout, TIMEOUT_MS);
    };
    EVENTS.forEach((ev) => window.addEventListener(ev, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(timer.current);
      EVENTS.forEach((ev) => window.removeEventListener(ev, reset));
    };
  }, []);

  return null;
}