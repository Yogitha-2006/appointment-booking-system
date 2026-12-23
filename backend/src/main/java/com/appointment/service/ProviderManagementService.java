package com.appointment.service;

import com.appointment.dto.*;
import com.appointment.entity.*;
import com.appointment.exception.BadRequestException;
import com.appointment.exception.ConflictException;
import com.appointment.exception.ForbiddenException;
import com.appointment.exception.ResourceNotFoundException;
import com.appointment.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ProviderManagementService {

    private final ProviderRepository providerRepository;
    private final UserRepository userRepository;
    private final ServiceRepository serviceRepository;
    private final ProviderServiceRepository providerServiceRepository;
    private final AvailabilityRepository availabilityRepository;
    private final AppointmentRepository appointmentRepository;
    private final DtoMapper dtoMapper;

    public ProviderManagementService(
            ProviderRepository providerRepository,
            UserRepository userRepository,
            ServiceRepository serviceRepository,
            ProviderServiceRepository providerServiceRepository,
            AvailabilityRepository availabilityRepository,
            AppointmentRepository appointmentRepository,
            DtoMapper dtoMapper
    ) {
        this.providerRepository = providerRepository;
        this.userRepository = userRepository;
        this.serviceRepository = serviceRepository;
        this.providerServiceRepository = providerServiceRepository;
        this.availabilityRepository = availabilityRepository;
        this.appointmentRepository = appointmentRepository;
        this.dtoMapper = dtoMapper;
    }

    public List<ProviderDTO> listApprovedProviders(String search, String city, Long serviceId) {
        List<Provider> providers = providerRepository.searchProviders(
                ProviderStatus.APPROVED,
                blankToNull(search),
                blankToNull(city),
                serviceId
        );
        return providers.stream()
                .map(p -> dtoMapper.toProviderDTO(p, providerServiceRepository.findByProviderId(p.getId())))
                .toList();
    }

    public ProviderDTO getProviderById(Long id) {
        Provider provider = providerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Provider not found with ID: " + id));
        return dtoMapper.toProviderDTO(provider, providerServiceRepository.findByProviderId(provider.getId()));
    }

    public ProviderDTO getMyProfile(String email) {
        Provider provider = getProviderByEmail(email);
        return dtoMapper.toProviderDTO(provider, providerServiceRepository.findByProviderId(provider.getId()));
    }

    @Transactional
    public ProviderDTO updateMyProfile(String email, UpdateProviderProfileRequest request) {
        Provider provider = getProviderByEmail(email);
        User user = provider.getUser();

        user.setFullName(request.getFullName().trim());
        user.setPhone(blankToNull(request.getPhone()));
        user.setAddress(blankToNull(request.getAddress()));
        userRepository.save(user);

        provider.setSpecialization(request.getSpecialization().trim());
        provider.setBio(blankToNull(request.getBio()));
        provider.setExperienceYears(Math.max(0, request.getExperienceYears()));
        provider.setQualification(blankToNull(request.getQualification()));
        provider.setClinicName(blankToNull(request.getClinicName()));
        provider.setAddress(blankToNull(request.getAddress()));
        provider.setCity(blankToNull(request.getCity()));
        provider.setConsultationFee(request.getConsultationFee());
        provider = providerRepository.save(provider);

        if (request.getServiceIds() != null) {
            List<ProviderService> existing = providerServiceRepository.findByProviderId(provider.getId());
            for (ProviderService ps : existing) {
                if (!request.getServiceIds().contains(ps.getService().getId())) {
                    providerServiceRepository.delete(ps);
                }
            }
            for (Long serviceId : request.getServiceIds()) {
                if (!providerServiceRepository.existsByProviderIdAndServiceId(provider.getId(), serviceId)) {
                    ServiceItem service = serviceRepository.findById(serviceId)
                            .orElseThrow(() -> new ResourceNotFoundException("Service not found with ID: " + serviceId));
                    ProviderService ps = new ProviderService();
                    ps.setProvider(provider);
                    ps.setService(service);
                    ps.setCustomPrice(service.getBasePrice());
                    ps.setCustomDurationMinutes(service.getDurationMinutes());
                    providerServiceRepository.save(ps);
                }
            }
        }

        return dtoMapper.toProviderDTO(provider, providerServiceRepository.findByProviderId(provider.getId()));
    }

    @Transactional
    public ProviderDTO addOrUpdateProviderService(String email, ProviderServiceRequest request) {
        Provider provider = getProviderByEmail(email);
        ServiceItem service = serviceRepository.findById(request.getServiceId())
                .orElseThrow(() -> new ResourceNotFoundException("Service not found with ID: " + request.getServiceId()));

        ProviderService ps = providerServiceRepository
                .findByProviderIdAndServiceId(provider.getId(), service.getId())
                .orElseGet(ProviderService::new);
        ps.setProvider(provider);
        ps.setService(service);
        ps.setCustomPrice(request.getCustomPrice() != null ? request.getCustomPrice() : service.getBasePrice());
        ps.setCustomDurationMinutes(request.getCustomDurationMinutes() != null
                ? request.getCustomDurationMinutes()
                : service.getDurationMinutes());
        providerServiceRepository.save(ps);

        return dtoMapper.toProviderDTO(provider, providerServiceRepository.findByProviderId(provider.getId()));
    }

    @Transactional
    public void removeProviderService(String email, Long serviceId) {
        Provider provider = getProviderByEmail(email);
        if (!providerServiceRepository.existsByProviderIdAndServiceId(provider.getId(), serviceId)) {
            throw new ResourceNotFoundException("This service is not assigned to your profile.");
        }
        providerServiceRepository.deleteByProviderIdAndServiceId(provider.getId(), serviceId);
    }

    public List<AvailabilityDTO> getPublicAvailability(Long providerId, LocalDate date) {
        if (!providerRepository.existsById(providerId)) {
            throw new ResourceNotFoundException("Provider not found with ID: " + providerId);
        }
        LocalDate today = LocalDate.now();
        LocalTime now = LocalTime.now();

        List<Availability> slots;
        if (date != null) {
            if (date.isBefore(today)) {
                return List.of();
            }
            slots = availabilityRepository.findByProviderIdAndAvailableDateAndBookedFalseOrderByStartTimeAsc(providerId, date);
        } else {
            slots = availabilityRepository
                    .findByProviderIdAndAvailableDateGreaterThanEqualAndBookedFalseOrderByAvailableDateAscStartTimeAsc(providerId, today);
        }

        // Exclude slots earlier than current time for today
        return slots.stream()
                .filter(s -> !s.getAvailableDate().isEqual(today) || s.getStartTime().isAfter(now))
                .map(dtoMapper::toAvailabilityDTO)
                .toList();
    }

    public List<AvailabilityDTO> getMyAvailability(String email, LocalDate date) {
        Provider provider = getProviderByEmail(email);
        List<Availability> slots;
        if (date != null) {
            slots = availabilityRepository.findByProviderIdAndAvailableDateOrderByStartTimeAsc(provider.getId(), date);
        } else {
            slots = availabilityRepository
                    .findByProviderIdAndAvailableDateGreaterThanEqualOrderByAvailableDateAscStartTimeAsc(
                            provider.getId(), LocalDate.now()
                    );
        }
        return slots.stream().map(dtoMapper::toAvailabilityDTO).toList();
    }

    @Transactional
    public List<AvailabilityDTO> addAvailability(String email, AvailabilityRequest request) {
        Provider provider = getProviderByEmail(email);
        LocalDate date = request.getAvailableDate();
        LocalTime start = request.getStartTime();
        LocalTime end = request.getEndTime();

        if (date.isBefore(LocalDate.now())) {
            throw new BadRequestException("Cannot create availability slots for a past date.");
        }
        if (date.isEqual(LocalDate.now()) && !start.isAfter(LocalTime.now())) {
            throw new BadRequestException("Start time for today must be in the future.");
        }
        if (!end.isAfter(start)) {
            throw new BadRequestException("End time must be after start time.");
        }

        List<Availability> created = new ArrayList<>();
        Integer duration = request.getSlotDurationMinutes();

        if (duration != null && duration > 0) {
            if (duration < 10 || duration > 240) {
                throw new BadRequestException("Slot duration must be between 10 and 240 minutes.");
            }
            LocalTime cursor = start;
            while (!cursor.plusMinutes(duration).isAfter(end)) {
                LocalTime slotEnd = cursor.plusMinutes(duration);
                if (!availabilityRepository.existsOverlappingSlot(provider.getId(), date, cursor, slotEnd)) {
                    Availability slot = new Availability();
                    slot.setProvider(provider);
                    slot.setAvailableDate(date);
                    slot.setStartTime(cursor);
                    slot.setEndTime(slotEnd);
                    slot.setBooked(false);
                    created.add(availabilityRepository.save(slot));
                }
                cursor = slotEnd;
            }
            if (created.isEmpty()) {
                throw new ConflictException("No new slots could be created (time range too short or overlaps existing slots).");
            }
        } else {
            if (availabilityRepository.existsOverlappingSlot(provider.getId(), date, start, end)) {
                throw new ConflictException("This time slot overlaps with an existing availability slot.");
            }
            Availability slot = new Availability();
            slot.setProvider(provider);
            slot.setAvailableDate(date);
            slot.setStartTime(start);
            slot.setEndTime(end);
            slot.setBooked(false);
            created.add(availabilityRepository.save(slot));
        }

        return created.stream().map(dtoMapper::toAvailabilityDTO).toList();
    }

    @Transactional
    public void deleteAvailabilitySlot(String email, Long slotId) {
        Provider provider = getProviderByEmail(email);
        Availability slot = availabilityRepository.findById(slotId)
                .orElseThrow(() -> new ResourceNotFoundException("Availability slot not found."));
        if (!slot.getProvider().getId().equals(provider.getId())) {
            throw new ForbiddenException("You can only delete your own availability slots.");
        }
        if (slot.isBooked()) {
            throw new ConflictException("Cannot delete a slot that is currently booked.");
        }
        if (appointmentRepository.existsByAvailabilityId(slot.getId())) {
            throw new ConflictException("Cannot delete a slot linked to historical appointments.");
        }
        availabilityRepository.delete(slot);
    }

    public DashboardStatsDTO getDashboardStats(String email) {
        Provider provider = getProviderByEmail(email);
        DashboardStatsDTO stats = new DashboardStatsDTO();
        stats.setTotalServices(providerServiceRepository.findByProviderId(provider.getId()).size());
        stats.setTotalAppointments(appointmentRepository.countByProviderId(provider.getId()));
        stats.setUpcomingAppointments(appointmentRepository.countUpcomingForProvider(provider.getId(), LocalDate.now()));
        stats.setPendingAppointments(appointmentRepository.countByProviderIdAndStatus(provider.getId(), AppointmentStatus.PENDING));
        stats.setConfirmedAppointments(appointmentRepository.countByProviderIdAndStatus(provider.getId(), AppointmentStatus.CONFIRMED));
        stats.setCompletedAppointments(appointmentRepository.countByProviderIdAndStatus(provider.getId(), AppointmentStatus.COMPLETED));
        stats.setCancelledAppointments(appointmentRepository.countByProviderIdAndStatus(provider.getId(), AppointmentStatus.CANCELLED));
        stats.setRejectedAppointments(appointmentRepository.countByProviderIdAndStatus(provider.getId(), AppointmentStatus.REJECTED));

        Map<String, Long> byStatus = new LinkedHashMap<>();
        byStatus.put("PENDING", stats.getPendingAppointments());
        byStatus.put("CONFIRMED", stats.getConfirmedAppointments());
        byStatus.put("COMPLETED", stats.getCompletedAppointments());
        byStatus.put("CANCELLED", stats.getCancelledAppointments());
        byStatus.put("REJECTED", stats.getRejectedAppointments());
        stats.setAppointmentsByStatus(byStatus);

        List<Appointment> recent = appointmentRepository.findByProviderIdOrderByAppointmentDateDescStartTimeDesc(provider.getId())
                .stream()
                .limit(5)
                .toList();
        stats.setRecentAppointments(recent.stream().map(dtoMapper::toAppointmentDTO).toList());
        return stats;
    }

    private Provider getProviderByEmail(String email) {
        return providerRepository.findByUserEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Provider profile not found for this account."));
    }

    private String blankToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
