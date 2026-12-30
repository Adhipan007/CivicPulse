export function Logo({ size = 28, compact = false }) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="9" fill="#1E2A44" />
        <path
          d="M7 17.5H11.5L14 11L17.5 21.5L20.5 14.5L22.5 17.5H25"
          stroke="#63D2DC"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="23.5" cy="9" r="3" fill="#F04E23" />
      </svg>
      {!compact && (
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.05 }}>
          <span style={{ fontSize: 16, fontWeight: 800, letterSpacing: '-0.03em', color: '#17202E' }}>
            Civic<span style={{ color: '#1E929E' }}>Pulse</span>
          </span>
          <span style={{ fontSize: 10, fontWeight: 600, color: '#667085', letterSpacing: '0.03em' }}>
            URBAN OPS
          </span>
        </div>
      )}
    </div>
  );
}
