import { useEffect, useState } from 'react';

/**
 * Hu Tao's speech bubble. Floats above her head (screen-space position handed
 * down from the 3D stage), types the line out, and pops when she speaks.
 */
export default function SpeechBubble({ line, headScreen, ready }) {
  const [typed, setTyped] = useState('');
  const [popping, setPopping] = useState(false);

  useEffect(() => {
    if (!line) return undefined;
    setTyped('');
    setPopping(true);
    const popTimer = setTimeout(() => setPopping(false), 320);

    let i = 0;
    const typeTimer = setInterval(() => {
      i += 1;
      setTyped(line.slice(0, i));
      if (i >= line.length) clearInterval(typeTimer);
    }, 18);

    return () => {
      clearTimeout(popTimer);
      clearInterval(typeTimer);
    };
  }, [line]);

  if (!ready) return null;

  // Fall back to a sensible spot before her head position is known
  const anchor = headScreen || {
    x: window.innerWidth > 900 ? window.innerWidth * 0.71 : window.innerWidth * 0.5,
    y: window.innerWidth > 900 ? window.innerHeight * 0.22 : window.innerHeight * 0.42,
  };

  const x = Math.max(120, Math.min(window.innerWidth - 120, anchor.x));
  const y = Math.max(90, Math.min(window.innerHeight - 60, anchor.y));

  return (
    <div
      className={`bubble${popping ? ' is-pop' : ''}`}
      style={{ left: `${x}px`, top: `${y}px` }}
      role="status"
      aria-live="polite"
    >
      <p>{typed || '\u00a0'}</p>
      <span className="bubble-tail" aria-hidden="true" />
    </div>
  );
}
