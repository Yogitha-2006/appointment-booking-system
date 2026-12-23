import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Calendar, CheckCircle2 } from 'lucide-react';
import api, { formatCurrency, formatDate, formatTime, getErrorMessage } from '../services/api';
import BookingForm from '../components/BookingForm';
import LoadingSpinner from '../components/LoadingSpinner';
import { usePageTitle } from '../hooks/usePageHelpers';

export default function BookingPage() {
  usePageTitle('Book Appointment');
  const { providerId: routeProviderId } = useParams();
  const [searchParams] = useSearchParams();

  const [services, setServices] = useState([]);
  const [allProviders, setAllProviders] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState(searchParams.get('serviceId') || '');
  const [selectedProviderId, setSelectedProviderId] = useState(routeProviderId || searchParams.get('providerId') || '');
  const [selectedDate, setSelectedDate] = useState(searchParams.get('date') || '');
  const [allProviderSlots, setAllProviderSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    Promise.all([api.get('/services'), api.get('/providers')])
      .then(([svcRes, provRes]) => {
        setServices(svcRes.data || []);
        const provs = provRes.data || [];
        setAllProviders(provs);

        // If navigated directly to /book/:providerId with no serviceId, preselect first offered service
        const targetProvId = routeProviderId || searchParams.get('providerId');
        if (targetProvId && !searchParams.get('serviceId')) {
          const found = provs.find((p) => String(p.id) === String(targetProvId));
          if (found?.services?.length) {
            setSelectedServiceId(String(found.services[0].id));
          }
        }
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [routeProviderId, searchParams]);

  // Filter providers offering selected service
  const filteredProviders = useMemo(() => {
    if (!selectedServiceId) return allProviders;
    return allProviders.filter((p) =>
      p.services?.some((s) => String(s.id) === String(selectedServiceId))
    );
  }, [allProviders, selectedServiceId]);

  // Load all upcoming open slots for the chosen provider
  useEffect(() => {
    if (!selectedProviderId) {
      setAllProviderSlots([]);
      setSelectedSlot(null);
      return;
    }
    setSlotsLoading(true);
    setError('');
    api.get(`/providers/${selectedProviderId}/availability`)
      .then((res) => {
        const openSlots = res.data || [];
        setAllProviderSlots(openSlots);

        const paramSlotId = searchParams.get('slotId');
        if (paramSlotId) {
          const match = openSlots.find((s) => String(s.id) === String(paramSlotId));
          if (match) {
            setSelectedDate(match.availableDate);
            setSelectedSlot(match);
          }
        } else if (!selectedDate && openSlots.length > 0) {
          setSelectedDate(openSlots[0].availableDate);
        }
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setSlotsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProviderId]);

  const availableDates = useMemo(() => {
    return Array.from(new Set(allProviderSlots.map((s) => s.availableDate)));
  }, [allProviderSlots]);

  const slotsForSelectedDate = useMemo(() => {
    if (!selectedDate) return [];
    return allProviderSlots.filter((s) => s.availableDate === selectedDate);
  }, [allProviderSlots, selectedDate]);

  const handleSelectService = (svcId) => {
    setSelectedServiceId(svcId);
    setSelectedSlot(null);
    // Clear provider if they don't offer the newly selected service
    if (selectedProviderId && svcId) {
      const stillValid = allProviders.some(
        (p) =>
          String(p.id) === String(selectedProviderId) &&
          p.services?.some((s) => String(s.id) === String(svcId))
      );
      if (!stillValid) {
        setSelectedProviderId('');
        setSelectedDate('');
      }
    }
  };

  const handleSelectProvider = (provId) => {
    setSelectedProviderId(provId);
    setSelectedSlot(null);
    setSelectedDate('');
  };

  const handleSelectDate = (dateIso) => {
    setSelectedDate(dateIso);
    setSelectedSlot(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!selectedServiceId || !selectedProviderId || !selectedSlot) {
      setError('Please select a service, provider, date, and available time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/appointments', {
        serviceId: Number(selectedServiceId),
        providerId: Number(selectedProviderId),
        availabilityId: selectedSlot.id,
        notes: notes.trim() || undefined,
      });
      setConfirmation(data);
    } catch (err) {
      setError(getErrorMessage(err));
      // Refresh slots in case someone booked it concurrently
      if (selectedProviderId) {
        api.get(`/providers/${selectedProviderId}/availability`)
          .then((res) => setAllProviderSlots(res.data || []))
          .catch(() => {});
        setSelectedSlot(null);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner text="Preparing booking page..." />;

  if (confirmation) {
    return (
      <section className="page-section">
        <div className="container" style={{ maxWidth: 620 }}>
          <div className="card" style={{ textAlign: 'center', padding: '44px 32px' }}>
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                background: 'var(--success-bg)',
                color: 'var(--success)',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto 18px',
              }}
            >
              <CheckCircle2 size={40} />
            </div>
            <h2>Appointment Booked Successfully!</h2>
            <p>
              Your slot has been reserved and saved to the database. The provider will review and
              confirm your request shortly.
            </p>

            <div
              style={{
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: 20,
                textAlign: 'left',
                margin: '24px 0',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: 'var(--text-muted)' }}>Booking Reference</span>
                <strong style={{ color: 'var(--primary)' }}>{confirmation.bookingReference}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: 'var(--text-muted)' }}>Service</span>
                <strong>{confirmation.serviceName}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: 'var(--text-muted)' }}>Provider</span>
                <strong>{confirmation.providerName}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: 'var(--text-muted)' }}>Date & Time</span>
                <strong>
                  {formatDate(confirmation.appointmentDate)} • {formatTime(confirmation.startTime)}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: 'var(--text-muted)' }}>Status</span>
                <strong>{confirmation.status}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Total Fee</span>
                <strong>{formatCurrency(confirmation.totalFee)}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/my-appointments" className="btn btn-primary">
                <Calendar size={16} /> View My Appointments
              </Link>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setConfirmation(null);
                  setSelectedSlot(null);
                  setNotes('');
                }}
              >
                Book Another
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>Book an Appointment</h1>
          <p>Select a service, choose your preferred provider, and lock in an available time slot.</p>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          <BookingForm
            services={services}
            providers={filteredProviders}
            selectedServiceId={selectedServiceId}
            selectedProviderId={selectedProviderId}
            selectedDate={selectedDate}
            selectedSlot={selectedSlot}
            notes={notes}
            availableSlots={slotsForSelectedDate}
            availableDates={availableDates}
            slotsLoading={slotsLoading}
            submitting={submitting}
            error={error}
            onSelectService={handleSelectService}
            onSelectProvider={handleSelectProvider}
            onSelectDate={handleSelectDate}
            onSelectSlot={setSelectedSlot}
            onChangeNotes={setNotes}
            onSubmit={handleSubmit}
          />
        </div>
      </section>
    </>
  );
}
