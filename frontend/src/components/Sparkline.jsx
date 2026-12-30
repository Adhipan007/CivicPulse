export function Sparkline({ data = [18, 26, 22, 34, 30, 42, 39, 51], width = 148, height = 46 }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = Math.max(1, max - min);
  const pad = 4;

  const points = data.map((val, i) => {
    const x = pad + (i / (data.length - 1)) * (width - pad * 2);
    const y = height - pad - ((val - min) / range) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const linePath = `M ${points.join(' L ')}`;
  const areaPath = `${linePath} L ${width - pad},${height - pad} L ${pad},${height - pad} Z`;
  const last = points[points.length - 1].split(',');

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" style={{ flexShrink: 0 }}>
      <defs>
        <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#63D2DC" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#63D2DC" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#sparkFill)" />
      <path
        d={linePath}
        fill="none"
        stroke="#63D2DC"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="320"
        style={{ animation: 'sparklineDraw 900ms cubic-bezier(.2,.8,.2,1) both' }}
      />
      <circle cx={last[0]} cy={last[1]} r="3.5" fill="#FDFCFA" stroke="#63D2DC" strokeWidth="2" />
    </svg>
  );
}
