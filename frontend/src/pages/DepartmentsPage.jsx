import { useData } from '../context/DataContext';
import { ProgressBar } from '../components/ProgressBar';

export function DepartmentsPage() {
  const { departments, wards } = useData();

  return (
    <>
      <div className="page-header anim-enter">
        <div>
          <h1 className="page-title">Departments & Wards</h1>
          <p className="page-subtitle">Service ownership, team capacity, and ward coverage</p>
        </div>
      </div>

      <div className="bento-grid">
        {departments.map((d, i) => (
          <section key={d.id} className={`bento-card col-span-4 anim-enter delay-${(i % 4) + 1}`}>
            <div className="card-head">
              <div>
                <h2 className="card-title">{d.name}</h2>
                <p className="card-meta">Lead: {d.lead}</p>
              </div>
              <span className="mono" style={{ fontWeight: 800, fontSize: 16, color: d.loadPct >= 85 ? '#DC2626' : '#1E2A44' }}>
                {d.loadPct}%
              </span>
            </div>
            <ProgressBar value={d.loadPct} color={d.loadPct >= 85 ? '#F04E23' : d.color} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--ink-secondary)' }}>
              <span>{d.activeCount} open in queue</span>
              <span className="mono">SLA: {d.slaHours}h</span>
            </div>
          </section>
        ))}

        <section className="bento-card col-span-12 anim-enter delay-3">
          <h2 className="card-title">Covered Wards</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
            {wards.map((w) => (
              <div key={w.id} style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{w.name}</div>
                <div className="card-meta mono" style={{ marginTop: 4 }}>Pop. {w.population.toLocaleString()}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
