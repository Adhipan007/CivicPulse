import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';

const SLIDES = [
  {
    badge: 'Multi-Org Civic Command',
    title: 'Every street issue, tracked end-to-end',
    text: 'Monitor active repairs, SLA deadlines, and audit-safe transitions across wards in real time.',
    pills: [
      { label: 'Active', val: '18', cls: 'is-teal' },
      { label: 'Resolved', val: '64', cls: 'is-emerald' },
      { label: 'In Review', val: '11', cls: 'is-amber' },
      { label: 'Overdue', val: '3', cls: 'is-red' },
    ],
    bars: [
      { name: 'Water & Drain', pct: 86, color: '#F04E23' },
      { name: 'Roads Dept', pct: 72, color: '#1E2A44' },
      { name: 'Lighting', pct: 48, color: '#0A7C74' },
    ],
  },
  {
    badge: 'Human-in-the-Loop AI',
    title: 'Smart triage, human approval first',
    text: 'AI recommends category, urgency, and likely duplicate reports—staff always review before routing.',
    pills: [
      { label: 'Active', val: '12', cls: 'is-teal' },
      { label: 'Resolved', val: '71', cls: 'is-emerald' },
      { label: 'In Review', val: '7', cls: 'is-amber' },
      { label: 'Overdue', val: '1', cls: 'is-red' },
    ],
    bars: [
      { name: 'AI Accuracy', pct: 94, color: '#0A7C74' },
      { name: 'Dup Review', pct: 64, color: '#C92C4A' },
      { name: 'Auto-Safe', pct: 100, color: '#1E2A44' },
    ],
  },
  {
    badge: 'Offline-Ready Field Sync',
    title: 'Built for crews on the ground',
    text: 'Queue inspections and completion photos offline and sync safely with optimistic lock checks.',
    pills: [
      { label: 'Active', val: '22', cls: 'is-teal' },
      { label: 'Resolved', val: '59', cls: 'is-emerald' },
      { label: 'In Review', val: '9', cls: 'is-amber' },
      { label: 'Overdue', val: '2', cls: 'is-red' },
    ],
    bars: [
      { name: 'Sync Queue', pct: 98, color: '#177A4C' },
      { name: 'Evidence OK', pct: 89, color: '#1E2A44' },
      { name: 'SLA Met', pct: 92, color: '#0A7C74' },
    ],
  },
];

export function BrandPanel() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 5200);
    return () => clearInterval(timer);
  }, []);

  const slide = SLIDES[index];

  return (
    <aside className="brand-panel" aria-label="CivicPulse highlights">
      <div className="brand-geo" aria-hidden="true">
        <div className="geo-triangle-orange" />
        <div className="geo-triangle-navy" />
        <div className="geo-arc-navy" />
        <div className="geo-semicircle-burgundy" />
        <div className="geo-dot-matrix" />
        <div className="geo-dot-matrix-bottom" />
      </div>

      <div className="brand-panel-badge">
        <ShieldCheck size={14} color="#0A7C74" />
        <span>{slide.badge}</span>
      </div>

      <div className="laptop-wrap">
        <div className="laptop-screen">
          <div className="laptop-topbar">
            <div className="laptop-dots">
              <span style={{ background: '#F04E23' }} />
              <span style={{ background: '#D97706' }} />
              <span style={{ background: '#177A4C' }} />
            </div>
            <span className="laptop-title">civicpulse.gov/overview</span>
          </div>

          <div className="laptop-pills">
            {slide.pills.map((pill) => (
              <div key={pill.label} className={`mock-pill ${pill.cls}`}>
                <span>{pill.label}</span>
                <span className="mock-pill-val">{pill.val}</span>
              </div>
            ))}
          </div>

          <div className="laptop-bars">
            {slide.bars.map((bar) => (
              <div key={bar.name} className="laptop-bar-row">
                <span>{bar.name}</span>
                <div className="laptop-bar-track">
                  <div
                    className="laptop-bar-fill"
                    style={{ width: `${bar.pct}%`, background: bar.color }}
                  />
                </div>
                <span className="mono" style={{ textAlign: 'right' }}>{bar.pct}%</span>
              </div>
            ))}
          </div>
        </div>
        <div className="laptop-base">
          <div className="laptop-notch" />
        </div>
      </div>

      <div className="brand-caption-area" key={index}>
        <p className="brand-caption-title">{slide.title}</p>
        <p className="brand-caption-text">{slide.text}</p>
        <div className="carousel-dots" role="tablist" aria-label="Feature slides">
          {SLIDES.map((s, i) => (
            <button
              key={s.title}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Show slide ${i + 1}: ${s.title}`}
              className={`carousel-dot ${i === index ? 'is-active' : ''}`}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
      </div>
    </aside>
  );
}
