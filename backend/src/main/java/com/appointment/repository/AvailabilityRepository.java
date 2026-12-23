package com.appointment.repository;

import com.appointment.entity.Availability;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

public interface AvailabilityRepository extends JpaRepository<Availability, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM Availability a WHERE a.id = :id")
    Optional<Availability> findByIdForUpdate(@Param("id") Long id);

    List<Availability> findByProviderIdAndAvailableDateOrderByStartTimeAsc(Long providerId, LocalDate date);

    List<Availability> findByProviderIdAndAvailableDateAndBookedFalseOrderByStartTimeAsc(
            Long providerId, LocalDate date
    );

    List<Availability> findByProviderIdAndAvailableDateGreaterThanEqualOrderByAvailableDateAscStartTimeAsc(
            Long providerId, LocalDate fromDate
    );

    List<Availability> findByProviderIdAndAvailableDateGreaterThanEqualAndBookedFalseOrderByAvailableDateAscStartTimeAsc(
            Long providerId, LocalDate fromDate
    );

    boolean existsByProviderIdAndAvailableDateAndStartTimeAndEndTime(
            Long providerId, LocalDate date, LocalTime startTime, LocalTime endTime
    );

    @Query("""
        SELECT COUNT(a) > 0 FROM Availability a
        WHERE a.provider.id = :providerId
          AND a.availableDate = :date
          AND a.startTime < :endTime
          AND a.endTime > :startTime
    """)
    boolean existsOverlappingSlot(
            @Param("providerId") Long providerId,
            @Param("date") LocalDate date,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime
    );
}
