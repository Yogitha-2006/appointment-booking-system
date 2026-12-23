import { useEffect, useState } from 'react';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | BookEase` : 'BookEase — Appointment Booking System';
  }, [title]);
}

export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
