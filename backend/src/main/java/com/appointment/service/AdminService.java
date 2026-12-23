package com.appointment.service;

import com.appointment.dto.*;
import com.appointment.entity.*;
import com.appointment.exception.BadRequestException;
import com.appointment.exception.ResourceNotFoundException;
import com.appointment.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final ProviderRepository providerRepository;
    private final ProviderServiceRepository providerServiceRepository;
    private final ServiceRepository serviceRepository;
    private final AppointmentRepository appointmentRepository;
    private final DtoMapper dtoMapper;

    public AdminService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            ProviderRepository providerRepository,
            ProviderServiceRepository providerServiceRepository,
            ServiceRepository serviceRepository,
            AppointmentRepository appointmentRepository,
            DtoMapper dtoMapper
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.providerRepository = providerRepository;
        this.providerServiceRepository = providerServiceRepository;
        this.serviceRepository = serviceRepository;
        this.appointmentRepository = appointmentRepository;
        this.dtoMapper = dtoMapper;
    }

    public DashboardStatsDTO getDashboardStats() {
        DashboardStatsDTO stats = new DashboardStatsDTO();
        stats.setTotalCustomers(userRepository.countByRoleName(RoleName.ROLE_CUSTOMER));
        stats.setTotalProviders(providerRepository.count());
        stats.setApprovedProviders(providerRepository.countByStatus(ProviderStatus.APPROVED));
        stats.setPendingProviders(providerRepository.countByStatus(ProviderStatus.PENDING));
        stats.setTotalServices(serviceRepository.count());
        stats.setTotalAppointments(appointmentRepository.count());
        stats.setPendingAppointments(appointmentRepository.countByStatus(AppointmentStatus.PENDING));
        stats.setConfirmedAppointments(appointmentRepository.countByStatus(AppointmentStatus.CONFIRMED));
        stats.setCompletedAppointments(appointmentRepository.countByStatus(AppointmentStatus.COMPLETED));
        stats.setCancelledAppointments(appointmentRepository.countByStatus(AppointmentStatus.CANCELLED));
        stats.setRejectedAppointments(appointmentRepository.countByStatus(AppointmentStatus.REJECTED));
        stats.setUpcomingAppointments(stats.getPendingAppointments() + stats.getConfirmedAppointments());

        Map<String, Long> byStatus = new LinkedHashMap<>();
        byStatus.put("PENDING", stats.getPendingAppointments());
        byStatus.put("CONFIRMED", stats.getConfirmedAppointments());
        byStatus.put("COMPLETED", stats.getCompletedAppointments());
        byStatus.put("CANCELLED", stats.getCancelledAppointments());
        byStatus.put("REJECTED", stats.getRejectedAppointments());
        stats.setAppointmentsByStatus(byStatus);

        List<Appointment> recent = appointmentRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .limit(8)
                .toList();
        stats.setRecentAppointments(recent.stream().map(dtoMapper::toAppointmentDTO).toList());
        return stats;
    }

    public List<UserProfileDTO> getAllUsers() {
        return userRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(u -> dtoMapper.toUserProfileDTO(u, providerRepository.findByUserId(u.getId()).orElse(null)))
                .toList();
    }

    public List<ProviderDTO> getAllProviders() {
        return providerRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(p -> dtoMapper.toProviderDTO(p, providerServiceRepository.findByProviderId(p.getId())))
                .toList();
    }

    public List<AppointmentDTO> getAllAppointments() {
        return appointmentRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(dtoMapper::toAppointmentDTO)
                .toList();
    }

    @Transactional
    public ProviderDTO updateProviderStatus(Long providerId, String statusStr) {
        Provider provider = providerRepository.findById(providerId)
                .orElseThrow(() -> new ResourceNotFoundException("Provider not found with ID: " + providerId));

        ProviderStatus status;
        try {
            status = ProviderStatus.valueOf(statusStr.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid provider status. Allowed: PENDING, APPROVED, DEACTIVATED.");
        }

        provider.setStatus(status);
        provider = providerRepository.save(provider);
        return dtoMapper.toProviderDTO(provider, providerServiceRepository.findByProviderId(provider.getId()));
    }

    @Transactional
    public UserProfileDTO updateUserRole(Long userId, String roleStr) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + userId));

        String normalized = roleStr.trim().toUpperCase();
        if (!normalized.startsWith("ROLE_")) {
            normalized = "ROLE_" + normalized;
        }
        RoleName roleName;
        try {
            roleName = RoleName.valueOf(normalized);
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid role. Allowed: CUSTOMER, PROVIDER, ADMIN.");
        }

        Role role = roleRepository.findByName(roleName)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleName));
        user.setRole(role);
        user = userRepository.save(user);

        Provider provider = providerRepository.findByUserId(user.getId()).orElse(null);
        // Ensure a provider record exists if promoted to ROLE_PROVIDER
        if (roleName == RoleName.ROLE_PROVIDER && provider == null) {
            provider = new Provider();
            provider.setUser(user);
            provider.setSpecialization("General Consultant");
            provider.setExperienceYears(0);
            provider.setConsultationFee(BigDecimal.ZERO);
            provider.setStatus(ProviderStatus.PENDING);
            provider.setRating(new BigDecimal("4.50"));
            provider = providerRepository.save(provider);
        }

        return dtoMapper.toUserProfileDTO(user, provider);
    }

    @Transactional
    public UserProfileDTO updateUserStatus(Long userId, boolean active, String adminEmail) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + userId));
        if (!active && user.getEmail().equalsIgnoreCase(adminEmail)) {
            throw new BadRequestException("You cannot deactivate your own admin account.");
        }
        user.setActive(active);
        user = userRepository.save(user);
        Provider provider = providerRepository.findByUserId(user.getId()).orElse(null);
        return dtoMapper.toUserProfileDTO(user, provider);
    }
}
