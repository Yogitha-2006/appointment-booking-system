import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Users } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import ProviderCard from '../components/ProviderCard';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { useDebounce, usePageTitle } from '../hooks/usePageHelpers';

export default function ProvidersPage() {
  usePageTitle('Providers');
  const [searchParams, setSearchParams] = useSearchParams();

  const [providers, setProviders] = useState([]);
  const [services, setServices] = useState([]);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [serviceId, setServiceId] = useState(searchParams.get('serviceId') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const debouncedCity = useDebounce(city, 250);

  useEffect(() => {
    api.get('/services').then((res) => setServices(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    setError('');
    const params = {};
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    if (debouncedCity.trim()) params.city = debouncedCity.trim();
    if (serviceId) params.serviceId = serviceId;

    api.get('/providers', { params })
      .then((res) => setProviders(res.data || []))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [debouncedSearch, debouncedCity, serviceId]);

  const handleReset = () => {
    setSearch('');
    setCity('');
    setServiceId('');
    setSearchParams({});
  };

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>Find Service Providers</h1>
          <p>Browse verified, admin-approved professionals and book directly with real-time slot visibility.</p>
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
                placeholder="Search by name, specialization, or clinic..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <input
              type="text"
              className="form-control"
              style={{ width: 190 }}
              placeholder="City (e.g. Hyderabad)"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />

            <select
              className="form-control"
              style={{ width: 230 }}
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
            >
              <option value="">All Services</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>

            {(search || city || serviceId) && (
              <button type="button" className="btn btn-outline" onClick={handleReset}>
                Reset
              </button>
            )}
          </div>

          <ErrorMessage message={error} />

          {loading ? (
            <LoadingSpinner text="Finding providers..." />
          ) : providers.length === 0 ? (
            <div className="empty-state">
              <Users size={42} />
              <h3>No approved providers found</h3>
              <p style={{ marginBottom: 0 }}>Try clearing your filters or searching a different city.</p>
            </div>
          ) : (
            <div className="grid-2">
              {providers.map((provider) => (
                <ProviderCard key={provider.id} provider={provider} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
