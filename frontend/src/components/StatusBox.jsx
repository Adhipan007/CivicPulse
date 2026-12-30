import { useEffect, useRef, useState } from 'react';

export function StatusBox({ label, count, tone, meta, delta, isActive, onClick }) {
  const [displayCount, setDisplayCount] = useState(0);
  const [touched, setTouched] = useState(false);
  const touchTimer = useRef(null);

  // Smooth initial count-up animation when count mounts or changes
  useEffect(() => {
    const start = displayCount;
    const end = Number(count) || 0;
    if (start === end) return undefined;
    const duration = 260;
    const startedAt = performance.now();
    let rafId;

    const step = (now) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayCount(Math.round(start + (end - start) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  const pulseTick = () => {
    setTouched(true);
    clearTimeout(touchTimer.current);
    touchTimer.current = setTimeout(() => setTouched(false), 180);
  };

  useEffect(() => () => clearTimeout(touchTimer.current), []);

  return (
    <button
      type="button"
      className={`status-box tone-${tone} ${isActive ? 'is-active-filter' : ''} ${touched ? 'is-touched' : ''}`}
      onClick={onClick}
      onMouseEnter={pulseTick}
      onTouchStart={pulseTick}
      aria-pressed={Boolean(isActive)}
      aria-label={`${label}: ${count} requests. ${meta}`}
    >
      <div className="status-box-top">
        <span className="status-box-label">
          <span className="status-box-dot" aria-hidden="true" />
          {label}
        </span>
      </div>

      <div className="status-box-num">{displayCount}</div>

      <div className="status-box-meta">
        <span>{meta}</span>
        {delta && <span className="status-box-delta">{delta}</span>}
      </div>
    </button>
  );
}
