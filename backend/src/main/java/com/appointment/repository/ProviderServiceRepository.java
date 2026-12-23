package com.appointment.repository;

import com.appointment.entity.ProviderService;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProviderServiceRepository extends JpaRepository<ProviderService, Long> {
    List<ProviderService> findByProviderId(Long providerId);
    List<ProviderService> findByServiceId(Long serviceId);
    Optional<ProviderService> findByProviderIdAndServiceId(Long providerId, Long serviceId);
    boolean existsByProviderIdAndServiceId(Long providerId, Long serviceId);
    void deleteByProviderIdAndServiceId(Long providerId, Long serviceId);
}
