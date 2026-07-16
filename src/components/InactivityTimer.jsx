import { useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';

const TIMEOUT_MS = 5 * 60 * 1000; // 5 minutos de inatividade
const EVENTS = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart', 'wheel'];

export default function InactivityTimer() {
  const timer = useRef(null);

  useEffect(() => {
    const efetuarLogout = () => {
      clearTimeout(timer.current);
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