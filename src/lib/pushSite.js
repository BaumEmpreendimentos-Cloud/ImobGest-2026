const CHAVE = 'push_site_agenda';
const LOGO = 'https://media.base44.com/images/public/6a52b53ec06fd769adf1edab/482304f0e_prumo_logo_512x512.png';

export const notificacoesSuportadas = () =>
  typeof window !== 'undefined' && 'Notification' in window;

export const notificacoesAtivas = () => {
  if (!notificacoesSuportadas()) return false;
  try {
    return localStorage.getItem(CHAVE) === '1' && Notification.permission === 'granted';
  } catch (e) {
    return false;
  }
};

export async function ativarNotificacoesSite() {
  if (!notificacoesSuportadas()) return { ok: false, motivo: 'sem_suporte' };
  if (Notification.permission === 'denied') return { ok: false, motivo: 'bloqueado' };
  const permissao =
    Notification.permission === 'granted'
      ? 'granted'
      : await Notification.requestPermission();
  if (permissao !== 'granted') return { ok: false, motivo: 'negado' };
  try {
    localStorage.setItem(CHAVE, '1');
  } catch (e) {
    return { ok: false, motivo: 'sem_suporte' };
  }
  return { ok: true };
}

export function desativarNotificacoesSite() {
  try {
    localStorage.setItem(CHAVE, '0');
  } catch (e) {
    // sem armazenamento local: nada a fazer
  }
}

export function exibirNotificacao(titulo, corpo) {
  if (!notificacoesAtivas()) return null;
  try {
    return new Notification(titulo, {
      body: corpo || '',
      icon: LOGO,
      tag: 'prumo-agenda',
      renotify: true,
    });
  } catch (e) {
    return null;
  }
}