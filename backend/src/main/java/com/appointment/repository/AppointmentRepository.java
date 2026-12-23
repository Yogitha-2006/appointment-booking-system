package com.appointment.repository;

import com.appointment.entity.Appointment;
import com.appointment.entity.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Collection;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    List<Appointment> findByCustomerIdOrderByAppointmentDateDescStartTimeDesc(Long customerId);
    List<Appointment> findByProviderIdOrderByAppointmentDateDescStartTimeDesc(Long providerId);
    List<Appointment> findAllByOrderByCreatedAtDesc();

    long countByStatus(AppointmentStatus status);
    long countByCustomerId(Long customerId);
    long countByCustomerIdAndStatus(Long customerId, AppointmentStatus status);
    long countByProviderId(Long providerId);
    long countByProviderIdAndStatus(Long providerId, AppointmentStatus status);

    @Query("""
        SELECT COUNT(a) > 0 FROM Appointment a
        WHERE a.provider.id = :providerId
          AND a.appointmentDate = :date
          AND a.startTime = :startTime
          AND a.status IN :activeStatuses
    """)
    boolean existsActiveBooking(
            @Param("providerId") Long providerId,
            @Param("date") LocalDate date,
            @Param("startTime") LocalTime startTime,
            @Param("activeStatuses") Collection<AppointmentStatus> activeStatuses
    );

    @Query("""
        SELECT COUNT(a) FROM Appointment a
        WHERE a.customer.id = :customerId
          AND a.appointmentDate >= :today
          AND a.status IN ('PENDING', 'CONFIRMED')
    """)
    long countUpcomingForCustomer(@Param("customerId") Long customerId, @Param("today") LocalDate today);

    @Query("""
        SELECT COUNT(a) FROM Appointment a
        WHERE a.provider.id = :providerId
          AND a.appointmentDate >= :today
          AND a.status IN ('PENDING', 'CONFIRMED')
    """)
    long countUpcomingForProvider(@Param("providerId") Long providerId, @Param("today") LocalDate today);

    boolean existsByAvailabilityId(Long availabilityId);
}
