export default function Sidebar({ title, items, activeKey, onSelect }) {
  return (
    <aside className="sidebar">
      {title && <div className="sidebar-title">{title}</div>}
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.key}
            type="button"
            className={`sidebar-item ${activeKey === item.key ? 'active' : ''}`}
            onClick={() => onSelect(item.key)}
          >
            {Icon && <Icon size={18} />}
            <span>{item.label}</span>
          </button>
        );
      })}
    </aside>
  );
}
