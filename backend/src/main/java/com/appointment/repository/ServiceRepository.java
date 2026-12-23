package com.appointment.repository;

import com.appointment.entity.ServiceItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ServiceRepository extends JpaRepository<ServiceItem, Long> {
    Optional<ServiceItem> findByNameIgnoreCase(String name);
    boolean existsByNameIgnoreCase(String name);
    List<ServiceItem> findByActiveTrueOrderByNameAsc();
    List<ServiceItem> findAllByOrderByNameAsc();
    long countByActiveTrue();

    @Query("""
        SELECT s FROM ServiceItem s
        WHERE (:activeOnly = false OR s.active = true)
          AND (:category IS NULL OR LOWER(s.category) = LOWER(:category))
          AND (:search IS NULL OR LOWER(s.name) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(COALESCE(s.description, '')) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(s.category) LIKE LOWER(CONCAT('%', :search, '%')))
        ORDER BY s.category ASC, s.name ASC
    """)
    List<ServiceItem> searchServices(
            @Param("activeOnly") boolean activeOnly,
            @Param("category") String category,
            @Param("search") String search
    );
}
