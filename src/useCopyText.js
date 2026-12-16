import { useEffect, useRef, useState } from 'react';

export default function useCopyText() {
  const [copied, setCopied] = useState('');
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  function reset() {
    clearTimeout(timer.current);
    setCopied('');
  }

  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
      clearTimeout(timer.current);
      setCopied(value);
      timer.current = setTimeout(() => setCopied(''), 2500);
    } catch {
      window.prompt('아래 내용을 복사해 주세요.', value);
    }
  }

  return { copied, copyText, reset };
}
