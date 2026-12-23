export default function DashboardCard({ label, value, icon: Icon, color = 'blue', hint }) {
  return (
    <div className="stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {hint && (
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>{hint}</div>
        )}
      </div>
      {Icon && (
        <div className={`stat-icon stat-${color}`}>
          <Icon size={24} />
        </div>
      )}
    </div>
  );
}
