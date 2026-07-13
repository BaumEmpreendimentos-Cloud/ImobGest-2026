import React, { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';

function formatBR(num) {
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num);
}

function parseBRToNumber(str) {
  if (!str) return 0;
  const digits = str.replace(/\D/g, '');
  if (!digits) return 0;
  return parseInt(digits, 10) / 100;
}

export default function MoneyInput({ value, onChange, ...props }) {
  const [display, setDisplay] = useState(() => {
    const num = Number(value);
    return !isNaN(num) && value !== '' && value != null ? formatBR(num) : '';
  });
  const isTypingRef = useRef(false);

  useEffect(() => {
    if (isTypingRef.current) return;
    const num = Number(value);
    setDisplay(!isNaN(num) && value !== '' && value != null ? formatBR(num) : '');
  }, [value]);

  const handleChange = (e) => {
    isTypingRef.current = true;
    const num = parseBRToNumber(e.target.value);
    setDisplay(formatBR(num));
    onChange(num);
    requestAnimationFrame(() => { isTypingRef.current = false; });
  };

  return <Input inputMode="numeric" value={display} onChange={handleChange} {...props} />;
}