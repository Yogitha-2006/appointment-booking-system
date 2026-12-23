export default function StatusBadge({ status }) {
  const normalized = (status || 'PENDING').toLowerCase();
  return <span className={`badge badge-${normalized}`}>{status}</span>;
}
