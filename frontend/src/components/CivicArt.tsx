import { Camera, ClipboardCheck, ShieldCheck, Wrench } from 'lucide-react';

/** Shared artwork so the landing, login and register screens look like one product. */
export function Geometry() {
  return (
    <div className="brand-geo" aria-hidden="true" style={{ background: 'none', borderRadius: 0 }}>
      <span className="geo-triangle-orange" />
      <span className="geo-triangle-navy" />
      <span className="geo-semicircle-burgundy" />
      <span className="geo-arc-navy" />
      <span className="geo-dot-matrix" />
      <span className="geo-dot-matrix-bottom" />
    </div>
  );
}

const FLOW = [
  { icon: Camera, label: 'Report', color: '#F04E23' },
  { icon: ClipboardCheck, label: 'Assign', color: '#1E2A44' },
  { icon: Wrench, label: 'Fix', color: '#C92C4A' },
  { icon: ShieldCheck, label: 'Verify', color: '#0A7C74' },
];
const PINS = [[62, 46, '#F04E23'], [168, 92, '#C92C4A'], [250, 40, '#0A7C74'], [292, 104, '#1E2A44']] as const;

export function LaptopArt() {
  return (
    <div className="laptop-wrap" role="img" aria-label="Illustration of the CivicPulse map and the report, assign, fix, verify steps">
      <div className="laptop-screen">
        <div className="laptop-topbar">
          <div className="laptop-dots">
            <span style={{ background: '#F04E23' }} />
            <span style={{ background: '#D97706' }} />
            <span style={{ background: '#177A4C' }} />
          </div>
          <span className="laptop-title">civicpulse / city map</span>
        </div>
        <svg viewBox="0 0 340 140" width="100%" style={{ display: 'block', borderRadius: 8, background: '#E4F4F5' }}>
          <path d="M0 0h96v52H0zM120 0h90v30h-90zM232 74h108v66H232zM0 92h74v48H0z" fill="#CBE9DD" />
          <path d="M-10 66C70 66 90 118 170 112S270 56 350 62" fill="none" stroke="#fff" strokeWidth="16" />
          <path d="M108-10v160M222-10v160" stroke="#fff" strokeWidth="10" />
          <path d="M-10 66C70 66 90 118 170 112S270 56 350 62" fill="none" stroke="#2BB3C0" strokeWidth="2" strokeDasharray="6 6" />
          {PINS.map(([x, y, fill]) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
              <ellipse cy="13" rx="8" ry="3" fill="#1E2A44" opacity=".18" />
              <path d="M0 12C-7 3-10-1-10-6a10 10 0 0 1 20 0c0 5-3 9-10 18z" fill={fill} />
              <circle cy="-6" r="3.6" fill="#fff" />
            </g>
          ))}
        </svg>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {FLOW.map(({ icon: Icon, label, color }) => (
            <span key={label} className="flex flex-col items-center gap-1 text-[10px] font-bold text-slate-600">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg text-white" style={{ background: color }}><Icon size={15} /></span>
              {label}
            </span>
          ))}
        </div>
      </div>
      <div className="laptop-base"><span className="laptop-notch" /></div>
    </div>
  );
}
