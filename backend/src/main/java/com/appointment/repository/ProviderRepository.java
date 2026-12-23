
package com.appointment.repository;

import com.appointment.entity.Provider;
import com.appointment.entity.ProviderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProviderRepository extends JpaRepository<Provider, Long> {

    Optional<Provider> findByUserId(Long userId);

    Optional<Provider> findByUserEmailIgnoreCase(String email);

    List<Provider> findByStatusOrderByRatingDesc(ProviderStatus status);

    List<Provider> findAllByOrderByCreatedAtDesc();

    long countByStatus(ProviderStatus status);

    @Query("""
        SELECT p FROM Provider p
        JOIN p.user u
        WHERE p.status = :status
          AND u.active = true
          AND (
              :search IS NULL
              OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
              OR LOWER(p.specialization) LIKE LOWER(CONCAT('%', :search, '%'))
              OR LOWER(COALESCE(p.clinicName, '')) LIKE LOWER(CONCAT('%', :search, '%'))
          )
          AND (
              :city IS NULL
              OR LOWER(COALESCE(p.city, '')) LIKE LOWER(CONCAT('%', :city, '%'))
          )
          AND (
              :serviceId IS NULL
              OR EXISTS (
                  SELECT ps2.id
                  FROM ProviderService ps2
                  WHERE ps2.provider = p
                    AND ps2.service.id = :serviceId
              )
          )
        ORDER BY p.rating DESC, u.fullName ASC
    """)
    List<Provider> searchProviders(
            @Param("status") ProviderStatus status,
            @Param("search") String search,
            @Param("city") String city,
            @Param("serviceId") Long serviceId
    );
}
