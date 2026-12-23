import { Calendar, CheckCircle2, Clock } from 'lucide-react';
import CalendarPicker from './CalendarPicker';
import ErrorMessage from './ErrorMessage';
import LoadingSpinner from './LoadingSpinner';
import { formatCurrency, formatDate, formatTime } from '../services/api';

export default function BookingForm({
  services,
  providers,
  selectedServiceId,
  selectedProviderId,
  selectedDate,
  selectedSlot,
  notes,
  availableSlots,
  availableDates,
  slotsLoading,
  submitting,
  error,
  onSelectService,
  onSelectProvider,
  onSelectDate,
  onSelectSlot,
  onChangeNotes,
  onSubmit,
}) {
  const selectedProvider = providers.find((p) => String(p.id) === String(selectedProviderId));
  const selectedService = services.find((s) => String(s.id) === String(selectedServiceId));
  const providerService = selectedProvider?.services?.find(
    (s) => String(s.id) === String(selectedServiceId)
  );
  const fee = providerService?.basePrice ?? selectedProvider?.consultationFee ?? selectedService?.basePrice ?? 0;

  return (
    <form onSubmit={onSubmit}>
      <ErrorMessage message={error} />

      <div className="stepper">
        <div className={`step-item ${selectedServiceId ? 'done' : 'active'}`}>
          <span className="step-num">1</span> Service
        </div>
        <div className={`step-item ${selectedProviderId ? 'done' : selectedServiceId ? 'active' : ''}`}>
          <span className="step-num">2</span> Provider
        </div>
        <div className={`step-item ${selectedDate ? 'done' : selectedProviderId ? 'active' : ''}`}>
          <span className="step-num">3</span> Date & Slot
        </div>
        <div className={`step-item ${selectedSlot ? 'active' : ''}`}>
          <span className="step-num">4</span> Confirm
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3 style={{ marginBottom: 16 }}>1. Select Service & Provider</h3>

          <div className="form-group">
            <label className="form-label">Service *</label>
            <select
              className="form-control"
              value={selectedServiceId}
              onChange={(e) => onSelectService(e.target.value)}
              required
            >
              <option value="">-- Choose a service --</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.category} • {formatCurrency(s.basePrice)})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Service Provider *</label>
            <select
              className="form-control"
              value={selectedProviderId}
              onChange={(e) => onSelectProvider(e.target.value)}
              required
            >
              <option value="">-- Choose a provider --</option>
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} — {p.specialization} ({p.city || 'Online'})
                </option>
              ))}
            </select>
            {selectedServiceId && providers.length === 0 && (
              <span className="form-error">
                No approved providers currently offer this service. Try selecting another service.
              </span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">2. Select Available Date *</label>
            <CalendarPicker
              selectedDate={selectedDate}
              onSelectDate={onSelectDate}
              availableDates={availableDates}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <h3 style={{ marginBottom: 12 }}>3. Choose a Time Slot</h3>
            {!selectedProviderId ? (
              <p style={{ marginBottom: 0 }}>Please select a provider to view open time slots.</p>
            ) : !selectedDate ? (
              <p style={{ marginBottom: 0 }}>Please click an available date on the calendar.</p>
            ) : slotsLoading ? (
              <LoadingSpinner text="Loading available slots..." />
            ) : availableSlots.length === 0 ? (
              <div className="alert alert-warning" style={{ marginBottom: 0 }}>
                No available slots on {formatDate(selectedDate)}. Highlighted dates on the calendar have open slots.
              </div>
            ) : (
              <div className="slot-grid">
                {availableSlots.map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={slot.booked}
                    className={`slot-btn ${selectedSlot?.id === slot.id ? 'selected' : ''}`}
                    onClick={() => onSelectSlot(slot)}
                  >
                    <Clock size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
                    {formatTime(slot.startTime)}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 12 }}>4. Booking Summary</h3>
            <div className="form-group">
              <label className="form-label">Notes for Provider (optional)</label>
              <textarea
                className="form-control"
                value={notes}
                onChange={(e) => onChangeNotes(e.target.value)}
                placeholder="Describe symptoms, questions, or preparation notes..."
                maxLength={1000}
              />
            </div>

            <div
              style={{
                background: 'var(--primary-light)',
                border: '1px solid var(--primary-subtle)',
                borderRadius: 10,
                padding: 16,
                marginBottom: 18,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Service</span>
                <strong>{selectedService?.name || '—'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Provider</span>
                <strong>{selectedProvider?.fullName || '—'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Date</span>
                <strong>{selectedDate ? formatDate(selectedDate) : '—'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Time</span>
                <strong>
                  {selectedSlot ? `${formatTime(selectedSlot.startTime)} – ${formatTime(selectedSlot.endTime)}` : '—'}
                </strong>
              </div>
              <div
                style={{
                  borderTop: '1px solid var(--primary-subtle)',
                  paddingTop: 10,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontWeight: 700 }}>Estimated Fee</span>
                <span className="price-tag">{formatCurrency(fee)}</span>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-block"
              disabled={submitting || !selectedServiceId || !selectedProviderId || !selectedSlot}
            >
              {submitting ? (
                'Confirming Booking...'
              ) : (
                <>
                  <CheckCircle2 size={18} /> Confirm Appointment
                </>
              )}
            </button>
            <div style={{ textAlign: 'center', fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 10 }}>
              <Calendar size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
              Slots are locked immediately in MySQL to prevent double bookings.
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
