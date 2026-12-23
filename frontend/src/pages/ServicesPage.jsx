import { useEffect, useMemo, useState } from 'react';
import { Briefcase, Search } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import ServiceCard from '../components/ServiceCard';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { useDebounce, usePageTitle } from '../hooks/usePageHelpers';

export default function ServicesPage() {
  usePageTitle('Services');
  const [services, setServices] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const debouncedSearch = useDebounce(search, 250);

  useEffect(() => {
    setLoading(true);
    setError('');
    const params = {};
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    if (category) params.category = category;

    api.get('/services', { params })
      .then((res) => setServices(res.data || []))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [debouncedSearch, category]);

  const categories = useMemo(() => {
    const unique = new Set(['Healthcare', 'Legal', 'Consulting', 'Finance', 'Education']);
    services.forEach((s) => s.category && unique.add(s.category));
    return Array.from(unique);
  }, [services]);

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>Available Services</h1>
          <p>Explore all active consultation and professional services across verified categories.</p>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          <div className="filter-bar">
            <div className="search-input-wrap">
              <Search size={18} />
              <input
                type="text"
                className="form-control"
                placeholder="Search services by name or keyword..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="form-control"
              style={{ width: 220 }}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>

            {(search || category) && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setSearch('');
                  setCategory('');
                }}
              >
                Reset
              </button>
            )}
          </div>

          <ErrorMessage message={error} />

          {loading ? (
            <LoadingSpinner text="Loading services..." />
          ) : services.length === 0 ? (
            <div className="empty-state">
              <Briefcase size={42} />
              <h3>No services matched your filter</h3>
              <p style={{ marginBottom: 0 }}>Try adjusting your search query or category filter.</p>
            </div>
          ) : (
            <div className="grid-3">
              {services.map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
