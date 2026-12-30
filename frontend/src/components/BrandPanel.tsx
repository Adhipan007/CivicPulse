import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Geometry, LaptopArt } from './CivicArt';

const SLIDES = [
  { title: 'Every street issue, tracked end-to-end', text: 'Follow each report from the first photo to the checked repair.' },
  { title: 'The right team for each problem', text: 'Managers triage reports and assign them to field officers.' },
  { title: 'Closed only after checking', text: 'A manager verifies the work, or reopens it with a reason.' },
];

export function BrandPanel() {
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setInterval(() => setSlide((s) => (s + 1) % SLIDES.length), 5000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <aside className="brand-panel" aria-label="How CivicPulse works">
      <Geometry />
      <span className="brand-panel-badge"><ShieldCheck size={13} color="#0A7C74" /> Multi-Org Civic Command</span>
      <LaptopArt />
      <div className="brand-caption-area">
        <div className="brand-caption-title">{SLIDES[slide].title}</div>
        <p className="brand-caption-text">{SLIDES[slide].text}</p>
        <div className="carousel-dots">
          {SLIDES.map((s, i) => (
            <button key={s.title} type="button" aria-label={`Show message: ${s.title}`} aria-pressed={i === slide}
              className={`carousel-dot ${i === slide ? 'is-active' : ''}`} onClick={() => setSlide(i)} />
          ))}
        </div>
      </div>
    </aside>
  );
}
