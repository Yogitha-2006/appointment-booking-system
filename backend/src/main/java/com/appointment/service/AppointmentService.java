package com.appointment.service;

import com.appointment.dto.AppointmentDTO;
import com.appointment.dto.CreateAppointmentRequest;
import com.appointment.dto.UpdateAppointmentStatusRequest;
import com.appointment.entity.*;
import com.appointment.exception.BadRequestException;
import com.appointment.exception.ConflictException;
import com.appointment.exception.ForbiddenException;
import com.appointment.exception.ResourceNotFoundException;
import com.appointment.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class AppointmentService {

    private static final Set<AppointmentStatus> ACTIVE_STATUSES =
            EnumSet.of(AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED, AppointmentStatus.COMPLETED);

    private final AppointmentRepository appointmentRepository;
    private final UserRepository userRepository;
    private final ProviderRepository providerRepository;
    private final ServiceRepository serviceRepository;
    private final ProviderServiceRepository providerServiceRepository;
    private final AvailabilityRepository availabilityRepository;
    private final DtoMapper dtoMapper;

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            UserRepository userRepository,
            ProviderRepository providerRepository,
            ServiceRepository serviceRepository,
            ProviderServiceRepository providerServiceRepository,
            AvailabilityRepository availabilityRepository,
            DtoMapper dtoMapper
    ) {
        this.appointmentRepository = appointmentRepository;
        this.userRepository = userRepository;
        this.providerRepository = providerRepository;
        this.serviceRepository = serviceRepository;
        this.providerServiceRepository = providerServiceRepository;
        this.availabilityRepository = availabilityRepository;
        this.dtoMapper = dtoMapper;
    }

    @Transactional
    public AppointmentDTO bookAppointment(String customerEmail, CreateAppointmentRequest request) {
        User customer = userRepository.findByEmailIgnoreCase(customerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Customer account not found."));

        Provider provider = providerRepository.findById(request.getProviderId())
                .orElseThrow(() -> new ResourceNotFoundException("Provider not found."));
        if (provider.getStatus() != ProviderStatus.APPROVED || !provider.getUser().isActive()) {
            throw new BadRequestException("This provider is currently not accepting appointments.");
        }

        ServiceItem service = serviceRepository.findById(request.getServiceId())
                .orElseThrow(() -> new ResourceNotFoundException("Service not found."));
        if (!service.isActive()) {
            throw new BadRequestException("This service is currently unavailable.");
        }

        // Verify provider offers this service and calculate fee
        ProviderService providerService = providerServiceRepository
                .findByProviderIdAndServiceId(provider.getId(), service.getId())
                .orElseThrow(() -> new BadRequestException("The selected provider does not offer this service."));

        // Acquire pessimistic write lock to strictly prevent double bookings under concurrency
        Availability slot = availabilityRepository.findByIdForUpdate(request.getAvailabilityId())
                .orElseThrow(() -> new ResourceNotFoundException("Selected time slot not found."));

        if (!slot.getProvider().getId().equals(provider.getId())) {
            throw new BadRequestException("The selected time slot does not belong to this provider.");
        }

        LocalDate today = LocalDate.now();
        if (slot.getAvailableDate().isBefore(today)) {
            throw new BadRequestException("Cannot book an appointment on a past date.");
        }
        if (slot.getAvailableDate().isEqual(today) && !slot.getStartTime().isAfter(LocalTime.now())) {
            throw new BadRequestException("Cannot book a time slot that has already passed.");
        }

        if (slot.isBooked()) {
            throw new ConflictException("This time slot is already booked. Please choose another slot.");
        }

        // Defense-in-depth check against active appointments on the same provider/date/startTime
        if (appointmentRepository.existsActiveBooking(
                provider.getId(), slot.getAvailableDate(), slot.getStartTime(), ACTIVE_STATUSES)) {
            throw new ConflictException("An active appointment already exists for this provider at the selected time.");
        }

        // Lock slot immediately
        slot.setBooked(true);
        availabilityRepository.save(slot);

        BigDecimal totalFee = providerService.getCustomPrice() != null
                ? providerService.getCustomPrice()
                : (provider.getConsultationFee() != null ? provider.getConsultationFee() : service.getBasePrice());

        Appointment appointment = new Appointment();
        appointment.setBookingReference(generateBookingReference(slot.getAvailableDate()));
        appointment.setCustomer(customer);
        appointment.setProvider(provider);
        appointment.setService(service);
        appointment.setAvailability(slot);
        appointment.setAppointmentDate(slot.getAvailableDate());
        appointment.setStartTime(slot.getStartTime());
        appointment.setEndTime(slot.getEndTime());
        appointment.setStatus(AppointmentStatus.PENDING);
        appointment.setNotes(request.getNotes() != null && !request.getNotes().isBlank() ? request.getNotes().trim() : null);
        appointment.setTotalFee(totalFee);

        appointment = appointmentRepository.save(appointment);
        return dtoMapper.toAppointmentDTO(appointment);
    }

    public List<AppointmentDTO> getCustomerAppointments(String customerEmail) {
        User customer = userRepository.findByEmailIgnoreCase(customerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Customer account not found."));
        return appointmentRepository.findByCustomerIdOrderByAppointmentDateDescStartTimeDesc(customer.getId())
                .stream()
                .map(dtoMapper::toAppointmentDTO)
                .toList();
    }

    public List<AppointmentDTO> getProviderAppointments(String providerEmail) {
        Provider provider = providerRepository.findByUserEmailIgnoreCase(providerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Provider profile not found."));
        return appointmentRepository.findByProviderIdOrderByAppointmentDateDescStartTimeDesc(provider.getId())
                .stream()
                .map(dtoMapper::toAppointmentDTO)
                .toList();
    }

    public AppointmentDTO getAppointmentById(Long id, String requesterEmail) {
        User requester = userRepository.findByEmailIgnoreCase(requesterEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with ID: " + id));
        verifyAccess(appointment, requester);
        return dtoMapper.toAppointmentDTO(appointment);
    }

    @Transactional
    public AppointmentDTO updateStatus(Long id, String requesterEmail, UpdateAppointmentStatusRequest request) {
        User requester = userRepository.findByEmailIgnoreCase(requesterEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with ID: " + id));

        AppointmentStatus targetStatus;
        try {
            targetStatus = AppointmentStatus.valueOf(request.getStatus().trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid status. Allowed: PENDING, CONFIRMED, REJECTED, CANCELLED, COMPLETED.");
        }

        RoleName role = requester.getRole().getName();
        AppointmentStatus currentStatus = appointment.getStatus();

        if (role == RoleName.ROLE_CUSTOMER) {
            if (!appointment.getCustomer().getId().equals(requester.getId())) {
                throw new ForbiddenException("You can only manage your own appointments.");
            }
            if (targetStatus != AppointmentStatus.CANCELLED) {
                throw new ForbiddenException("Customers can only cancel their appointments.");
            }
            if (currentStatus != AppointmentStatus.PENDING && currentStatus != AppointmentStatus.CONFIRMED) {
                throw new BadRequestException("Only pending or confirmed appointments can be cancelled.");
            }
        } else if (role == RoleName.ROLE_PROVIDER) {
            if (!appointment.getProvider().getUser().getId().equals(requester.getId())) {
                throw new ForbiddenException("You can only manage appointments assigned to you.");
            }
            validateProviderTransition(currentStatus, targetStatus);
        }
        // Admin can adjust status with slot synchronization below

        appointment.setStatus(targetStatus);
        if (request.getReason() != null && !request.getReason().isBlank()) {
            appointment.setCancellationReason(request.getReason().trim());
        }

        // Release availability slot when cancelled or rejected
        if (targetStatus == AppointmentStatus.CANCELLED || targetStatus == AppointmentStatus.REJECTED) {
            releaseSlot(appointment.getAvailability().getId());
        } else if (targetStatus == AppointmentStatus.CONFIRMED &&
                (currentStatus == AppointmentStatus.CANCELLED || currentStatus == AppointmentStatus.REJECTED)) {
            rebookSlot(appointment.getAvailability().getId());
        }

        appointment = appointmentRepository.save(appointment);
        return dtoMapper.toAppointmentDTO(appointment);
    }

    @Transactional
    public AppointmentDTO cancelOrDelete(Long id, String requesterEmail, String reason) {
        User requester = userRepository.findByEmailIgnoreCase(requesterEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with ID: " + id));
        verifyAccess(appointment, requester);

        if (appointment.getStatus() == AppointmentStatus.COMPLETED) {
            throw new BadRequestException("Completed appointments cannot be cancelled.");
        }
        if (appointment.getStatus() != AppointmentStatus.CANCELLED && appointment.getStatus() != AppointmentStatus.REJECTED) {
            appointment.setStatus(AppointmentStatus.CANCELLED);
            appointment.setCancellationReason(reason != null && !reason.isBlank()
                    ? reason.trim()
                    : "Cancelled by " + requester.getRole().getName().name().replace("ROLE_", "").toLowerCase());
            releaseSlot(appointment.getAvailability().getId());
            appointment = appointmentRepository.save(appointment);
        }
        return dtoMapper.toAppointmentDTO(appointment);
    }

    private void validateProviderTransition(AppointmentStatus current, AppointmentStatus target) {
        if (current == target) {
            return;
        }
        switch (target) {
            case CONFIRMED -> {
                if (current != AppointmentStatus.PENDING) {
                    throw new BadRequestException("Only pending appointments can be confirmed.");
                }
            }
            case REJECTED -> {
                if (current != AppointmentStatus.PENDING) {
                    throw new BadRequestException("Only pending appointments can be rejected.");
                }
            }
            case COMPLETED -> {
                if (current != AppointmentStatus.CONFIRMED) {
                    throw new BadRequestException("Only confirmed appointments can be marked as completed.");
                }
            }
            case CANCELLED -> {
                if (current != AppointmentStatus.PENDING && current != AppointmentStatus.CONFIRMED) {
                    throw new BadRequestException("Only pending or confirmed appointments can be cancelled.");
                }
            }
            default -> throw new BadRequestException("Invalid appointment status transition.");
        }
    }

    private void verifyAccess(Appointment appointment, User requester) {
        RoleName role = requester.getRole().getName();
        if (role == RoleName.ROLE_ADMIN) return;
        if (role == RoleName.ROLE_CUSTOMER && appointment.getCustomer().getId().equals(requester.getId())) return;
        if (role == RoleName.ROLE_PROVIDER && appointment.getProvider().getUser().getId().equals(requester.getId())) return;
        throw new ForbiddenException("You do not have permission to access this appointment.");
    }

    private void releaseSlot(Long availabilityId) {
        availabilityRepository.findByIdForUpdate(availabilityId).ifPresent(slot -> {
            slot.setBooked(false);
            availabilityRepository.save(slot);
        });
    }

    private void rebookSlot(Long availabilityId) {
        Availability slot = availabilityRepository.findByIdForUpdate(availabilityId)
                .orElseThrow(() -> new ResourceNotFoundException("Availability slot not found."));
        if (slot.isBooked()) {
            throw new ConflictException("The original slot has already been booked by another customer.");
        }
        slot.setBooked(true);
        availabilityRepository.save(slot);
    }

    private String generateBookingReference(LocalDate date) {
        String datePart = date.format(DateTimeFormatter.BASIC_ISO_DATE);
        String randomPart = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "APT-" + datePart + "-" + randomPart;
    }
}
