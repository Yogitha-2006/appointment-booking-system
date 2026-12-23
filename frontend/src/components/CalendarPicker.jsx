import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toIsoDate(year, monthIndex, day) {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export default function CalendarPicker({ selectedDate, onSelectDate, availableDates = [] }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const availableSet = new Set(availableDates);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const cells = [];
  for (let i = 0; i < firstDay; i += 1) {
    cells.push(<div key={`empty-${i}`} />);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const iso = toIsoDate(viewYear, viewMonth, day);
    const cellDate = new Date(viewYear, viewMonth, day);
    const isPast = cellDate < today;
    const isSelected = iso === selectedDate;
    const hasSlots = availableSet.has(iso);

    cells.push(
      <button
        key={iso}
        type="button"
        disabled={isPast}
        onClick={() => onSelectDate(iso)}
        className={`calendar-day ${hasSlots ? 'has-slots' : ''} ${isSelected ? 'selected' : ''}`}
        title={hasSlots ? 'Available slots on this date' : isPast ? 'Past date' : 'Check availability'}
      >
        {day}
      </button>
    );
  }

  return (
    <div className="calendar-box">
      <div className="calendar-header">
        <button type="button" className="btn btn-outline btn-sm" onClick={prevMonth} aria-label="Previous month">
          <ChevronLeft size={16} />
        </button>
        <strong>{monthLabel}</strong>
        <button type="button" className="btn btn-outline btn-sm" onClick={nextMonth} aria-label="Next month">
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="calendar-grid">
        {DAYS.map((d) => (
          <div key={d} className="calendar-dow">{d}</div>
        ))}
        {cells}
      </div>
      <div style={{ display: 'flex', gap: 14, marginTop: 12, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: 'var(--primary-light)', border: '1px solid var(--primary-subtle)' }} />
          Has open slots
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: 'var(--primary)' }} />
          Selected
        </span>
      </div>
    </div>
  );
}
