import { useEffect, useRef, useState } from 'react';

/**
 * Mobile-only pull-to-refresh. Attaches to the nearest <main> scroll
 * container and calls onRefresh when the user pulls down from the top.
 * Desktop is unaffected (disabled via matchMedia).
 */
export function usePullToRefresh(onRefresh, { threshold = 70, max = 100 } = {}) {
  const [distance, setDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const distanceRef = useRef(0);
  const startY = useRef(null);
  const active = useRef(false);
  const enabled = useRef(false);
  const onRefreshRef = useRef(onRefresh);

  useEffect(() => { onRefreshRef.current = onRefresh; }, [onRefresh]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => { enabled.current = mq.matches; };
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    const container = document.querySelector('main');
    if (!container) return;

    const indicator = document.createElement('div');
    indicator.style.cssText =
      'position:fixed;top:env(safe-area-inset-top);left:0;right:0;' +
      'display:flex;justify-content:center;pointer-events:none;z-index:60;' +
      'opacity:0;transition:opacity .15s;will-change:transform;';
    indicator.innerHTML =
      '<div style="margin-top:8px;width:26px;height:26px;' +
      'border:3px solid #e5e7eb;border-top-color:#E07B39;border-radius:50%;"></div>';
    document.body.appendChild(indicator);

    const paint = (dist, spinning) => {
      indicator.style.opacity = dist > 0 || spinning ? '1' : '0';
      indicator.style.transform = `translateY(${spinning ? 36 : dist}px)`;
      indicator.firstChild.style.animation = spinning ? 'ptr-spin .7s linear infinite' : 'none';
    };

    const onTouchStart = (e) => {
      if (!enabled.current || refreshing) return;
      if (container.scrollTop <= 0) {
        startY.current = e.touches[0].clientY;
        active.current = true;
      } else {
        startY.current = null;
        active.current = false;
      }
    };

    const onTouchMove = (e) => {
      if (!active.current || startY.current == null) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy > 0 && container.scrollTop <= 0) {
        const d = Math.min(max, dy * 0.5);
        distanceRef.current = d;
        setDistance(d);
        paint(d, false);
        e.preventDefault();
      } else if (dy <= 0 && distanceRef.current !== 0) {
        distanceRef.current = 0;
        setDistance(0);
        paint(0, false);
      }
    };

    const onTouchEnd = async () => {
      if (!active.current) return;
      active.current = false;
      startY.current = null;
      if (distanceRef.current > threshold) {
        setRefreshing(true);
        paint(threshold, true);
        distanceRef.current = 0;
        setDistance(0);
        try {
          await onRefreshRef.current?.();
        } catch (e) {
          console.error('pull-to-refresh:', e);
        } finally {
          setRefreshing(false);
          paint(0, false);
        }
      } else {
        distanceRef.current = 0;
        setDistance(0);
        paint(0, false);
      }
    };

    container.addEventListener('touchstart', onTouchStart, { passive: true });
    container.addEventListener('touchmove', onTouchMove, { passive: false });
    container.addEventListener('touchend', onTouchEnd, { passive: true });
    container.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('touchcancel', onTouchEnd);
      indicator.remove();
    };
  }, [refreshing, threshold, max]);

  return { distance, refreshing };
}