package com.appointment.service;

import com.appointment.dto.DashboardStatsDTO;
import com.appointment.dto.UpdateUserProfileRequest;
import com.appointment.dto.UserProfileDTO;
import com.appointment.entity.Appointment;
import com.appointment.entity.AppointmentStatus;
import com.appointment.entity.User;
import com.appointment.exception.ResourceNotFoundException;
import com.appointment.repository.AppointmentRepository;
import com.appointment.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class CustomerService {

    private final UserRepository userRepository;
    private final AppointmentRepository appointmentRepository;
    private final DtoMapper dtoMapper;

    public CustomerService(UserRepository userRepository, AppointmentRepository appointmentRepository, DtoMapper dtoMapper) {
        this.userRepository = userRepository;
        this.appointmentRepository = appointmentRepository;
        this.dtoMapper = dtoMapper;
    }

    public UserProfileDTO getProfile(String email) {
        User user = getUserByEmail(email);
        return dtoMapper.toUserProfileDTO(user, null);
    }

    @Transactional
    public UserProfileDTO updateProfile(String email, UpdateUserProfileRequest request) {
        User user = getUserByEmail(email);
        user.setFullName(request.getFullName().trim());
        user.setPhone(request.getPhone() != null && !request.getPhone().isBlank() ? request.getPhone().trim() : null);
        user.setAddress(request.getAddress() != null && !request.getAddress().isBlank() ? request.getAddress().trim() : null);
        user = userRepository.save(user);
        return dtoMapper.toUserProfileDTO(user, null);
    }

    public DashboardStatsDTO getDashboardStats(String email) {
        User user = getUserByEmail(email);
        DashboardStatsDTO stats = new DashboardStatsDTO();
        stats.setTotalAppointments(appointmentRepository.countByCustomerId(user.getId()));
        stats.setUpcomingAppointments(appointmentRepository.countUpcomingForCustomer(user.getId(), LocalDate.now()));
        stats.setPendingAppointments(appointmentRepository.countByCustomerIdAndStatus(user.getId(), AppointmentStatus.PENDING));
        stats.setConfirmedAppointments(appointmentRepository.countByCustomerIdAndStatus(user.getId(), AppointmentStatus.CONFIRMED));
        stats.setCompletedAppointments(appointmentRepository.countByCustomerIdAndStatus(user.getId(), AppointmentStatus.COMPLETED));
        stats.setCancelledAppointments(appointmentRepository.countByCustomerIdAndStatus(user.getId(), AppointmentStatus.CANCELLED));
        stats.setRejectedAppointments(appointmentRepository.countByCustomerIdAndStatus(user.getId(), AppointmentStatus.REJECTED));

        Map<String, Long> byStatus = new LinkedHashMap<>();
        byStatus.put("PENDING", stats.getPendingAppointments());
        byStatus.put("CONFIRMED", stats.getConfirmedAppointments());
        byStatus.put("COMPLETED", stats.getCompletedAppointments());
        byStatus.put("CANCELLED", stats.getCancelledAppointments());
        byStatus.put("REJECTED", stats.getRejectedAppointments());
        stats.setAppointmentsByStatus(byStatus);

        List<Appointment> recent = appointmentRepository.findByCustomerIdOrderByAppointmentDateDescStartTimeDesc(user.getId())
                .stream()
                .limit(5)
                .toList();
        stats.setRecentAppointments(recent.stream().map(dtoMapper::toAppointmentDTO).toList());
        return stats;
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Customer account not found."));
    }
}
