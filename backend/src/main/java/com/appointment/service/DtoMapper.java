package com.appointment.service;

import com.appointment.dto.*;
import com.appointment.entity.*;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DtoMapper {

    public UserProfileDTO toUserProfileDTO(User user, Provider provider) {
        UserProfileDTO dto = new UserProfileDTO();
        dto.setId(user.getId());
        dto.setFullName(user.getFullName());
        dto.setEmail(user.getEmail());
        dto.setPhone(user.getPhone());
        dto.setAddress(user.getAddress());
        dto.setRole(user.getRole().getName().name());
        dto.setActive(user.isActive());
        dto.setCreatedAt(user.getCreatedAt());
        if (provider != null) {
            dto.setProviderId(provider.getId());
            dto.setProviderStatus(provider.getStatus().name());
        }
        return dto;
    }

    public ServiceDTO toServiceDTO(ServiceItem service) {
        ServiceDTO dto = new ServiceDTO();
        dto.setId(service.getId());
        dto.setName(service.getName());
        dto.setCategory(service.getCategory());
        dto.setDescription(service.getDescription());
        dto.setDurationMinutes(service.getDurationMinutes());
        dto.setBasePrice(service.getBasePrice());
        dto.setActive(service.isActive());
        return dto;
    }

    public ServiceDTO toServiceDTO(ProviderService ps) {
        ServiceItem service = ps.getService();
        ServiceDTO dto = toServiceDTO(service);
        if (ps.getCustomPrice() != null) {
            dto.setBasePrice(ps.getCustomPrice());
        }
        if (ps.getCustomDurationMinutes() != null) {
            dto.setDurationMinutes(ps.getCustomDurationMinutes());
        }
        return dto;
    }

    public ProviderDTO toProviderDTO(Provider provider, List<ProviderService> providerServices) {
        ProviderDTO dto = new ProviderDTO();
        dto.setId(provider.getId());
        dto.setUserId(provider.getUser().getId());
        dto.setFullName(provider.getUser().getFullName());
        dto.setEmail(provider.getUser().getEmail());
        dto.setPhone(provider.getUser().getPhone());
        dto.setSpecialization(provider.getSpecialization());
        dto.setBio(provider.getBio());
        dto.setExperienceYears(provider.getExperienceYears());
        dto.setQualification(provider.getQualification());
        dto.setClinicName(provider.getClinicName());
        dto.setAddress(provider.getAddress());
        dto.setCity(provider.getCity());
        dto.setConsultationFee(provider.getConsultationFee());
        dto.setStatus(provider.getStatus().name());
        dto.setRating(provider.getRating());
        dto.setUserActive(provider.getUser().isActive());
        dto.setServices(providerServices.stream().map(this::toServiceDTO).toList());
        return dto;
    }

    public AvailabilityDTO toAvailabilityDTO(Availability slot) {
        AvailabilityDTO dto = new AvailabilityDTO();
        dto.setId(slot.getId());
        dto.setProviderId(slot.getProvider().getId());
        dto.setAvailableDate(slot.getAvailableDate());
        dto.setStartTime(slot.getStartTime());
        dto.setEndTime(slot.getEndTime());
        dto.setBooked(slot.isBooked());
        return dto;
    }

    public AppointmentDTO toAppointmentDTO(Appointment a) {
        AppointmentDTO dto = new AppointmentDTO();
        dto.setId(a.getId());
        dto.setBookingReference(a.getBookingReference());
        dto.setCustomerId(a.getCustomer().getId());
        dto.setCustomerName(a.getCustomer().getFullName());
        dto.setCustomerEmail(a.getCustomer().getEmail());
        dto.setCustomerPhone(a.getCustomer().getPhone());
        dto.setProviderId(a.getProvider().getId());
        dto.setProviderName(a.getProvider().getUser().getFullName());
        dto.setProviderSpecialization(a.getProvider().getSpecialization());
        dto.setClinicName(a.getProvider().getClinicName());
        dto.setServiceId(a.getService().getId());
        dto.setServiceName(a.getService().getName());
        dto.setServiceCategory(a.getService().getCategory());
        dto.setAvailabilityId(a.getAvailability().getId());
        dto.setAppointmentDate(a.getAppointmentDate());
        dto.setStartTime(a.getStartTime());
        dto.setEndTime(a.getEndTime());
        dto.setStatus(a.getStatus().name());
        dto.setNotes(a.getNotes());
        dto.setCancellationReason(a.getCancellationReason());
        dto.setTotalFee(a.getTotalFee());
        dto.setCreatedAt(a.getCreatedAt());
        return dto;
    }
}
