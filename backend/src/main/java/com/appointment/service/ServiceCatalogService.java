package com.appointment.service;

import com.appointment.dto.ServiceDTO;
import com.appointment.dto.ServiceRequest;
import com.appointment.entity.Provider;
import com.appointment.entity.ProviderService;
import com.appointment.entity.ServiceItem;
import com.appointment.exception.ConflictException;
import com.appointment.exception.ResourceNotFoundException;
import com.appointment.repository.ProviderRepository;
import com.appointment.repository.ProviderServiceRepository;
import com.appointment.repository.ServiceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ServiceCatalogService {

    private final ServiceRepository serviceRepository;
    private final ProviderRepository providerRepository;
    private final ProviderServiceRepository providerServiceRepository;
    private final DtoMapper dtoMapper;

    public ServiceCatalogService(
            ServiceRepository serviceRepository,
            ProviderRepository providerRepository,
            ProviderServiceRepository providerServiceRepository,
            DtoMapper dtoMapper
    ) {
        this.serviceRepository = serviceRepository;
        this.providerRepository = providerRepository;
        this.providerServiceRepository = providerServiceRepository;
        this.dtoMapper = dtoMapper;
    }

    public List<ServiceDTO> listServices(String search, String category, boolean activeOnly) {
        String normalizedSearch = blankToNull(search);
        String normalizedCategory = blankToNull(category);
        return serviceRepository.searchServices(activeOnly, normalizedCategory, normalizedSearch)
                .stream()
                .map(dtoMapper::toServiceDTO)
                .toList();
    }

    public ServiceDTO getServiceById(Long id) {
        ServiceItem item = serviceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Service not found with ID: " + id));
        return dtoMapper.toServiceDTO(item);
    }

    @Transactional
    public ServiceDTO createService(ServiceRequest request, String creatorEmail, boolean isProvider) {
        String name = request.getName().trim();
        if (serviceRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException("A service named '" + name + "' already exists.");
        }

        ServiceItem item = new ServiceItem();
        item.setName(name);
        item.setCategory(request.getCategory().trim());
        item.setDescription(blankToNull(request.getDescription()));
        item.setDurationMinutes(request.getDurationMinutes());
        item.setBasePrice(request.getBasePrice());
        item.setActive(request.getActive() == null || request.getActive());
        item = serviceRepository.save(item);

        // If created by a provider, automatically link it to their profile
        if (isProvider && creatorEmail != null) {
            Provider provider = providerRepository.findByUserEmailIgnoreCase(creatorEmail).orElse(null);
            if (provider != null && !providerServiceRepository.existsByProviderIdAndServiceId(provider.getId(), item.getId())) {
                ProviderService ps = new ProviderService();
                ps.setProvider(provider);
                ps.setService(item);
                ps.setCustomPrice(item.getBasePrice());
                ps.setCustomDurationMinutes(item.getDurationMinutes());
                providerServiceRepository.save(ps);
            }
        }

        return dtoMapper.toServiceDTO(item);
    }

    @Transactional
    public ServiceDTO updateService(Long id, ServiceRequest request) {
        ServiceItem item = serviceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Service not found with ID: " + id));

        String newName = request.getName().trim();
        serviceRepository.findByNameIgnoreCase(newName).ifPresent(existing -> {
            if (!existing.getId().equals(id)) {
                throw new ConflictException("Another service named '" + newName + "' already exists.");
            }
        });

        item.setName(newName);
        item.setCategory(request.getCategory().trim());
        item.setDescription(blankToNull(request.getDescription()));
        item.setDurationMinutes(request.getDurationMinutes());
        item.setBasePrice(request.getBasePrice());
        if (request.getActive() != null) {
            item.setActive(request.getActive());
        }
        return dtoMapper.toServiceDTO(serviceRepository.save(item));
    }

    @Transactional
    public void deleteService(Long id) {
        ServiceItem item = serviceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Service not found with ID: " + id));
        serviceRepository.delete(item);
    }

    private String blankToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
