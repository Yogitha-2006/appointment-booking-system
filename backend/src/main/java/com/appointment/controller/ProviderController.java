package com.appointment.controller;

import com.appointment.dto.*;
import com.appointment.service.ProviderManagementService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/providers")
public class ProviderController {

    private final ProviderManagementService providerService;

    public ProviderController(ProviderManagementService providerService) {
        this.providerService = providerService;
    }

    @GetMapping
    public ResponseEntity<List<ProviderDTO>> listProviders(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Long serviceId
    ) {
        return ResponseEntity.ok(providerService.listApprovedProviders(search, city, serviceId));
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<ProviderDTO> getMyProfile(Authentication authentication) {
        return ResponseEntity.ok(providerService.getMyProfile(authentication.getName()));
    }

    @GetMapping("/dashboard")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<DashboardStatsDTO> getDashboard(Authentication authentication) {
        return ResponseEntity.ok(providerService.getDashboardStats(authentication.getName()));
    }

    @PutMapping("/profile")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<ProviderDTO> updateProfile(
            Authentication authentication,
            @Valid @RequestBody UpdateProviderProfileRequest request
    ) {
        return ResponseEntity.ok(providerService.updateMyProfile(authentication.getName(), request));
    }

    @PostMapping("/services")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<ProviderDTO> addOrUpdateService(
            Authentication authentication,
            @Valid @RequestBody ProviderServiceRequest request
    ) {
        return ResponseEntity.ok(providerService.addOrUpdateProviderService(authentication.getName(), request));
    }

    @DeleteMapping("/services/{serviceId}")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<ApiResponse> removeService(
            Authentication authentication,
            @PathVariable Long serviceId
    ) {
        providerService.removeProviderService(authentication.getName(), serviceId);
        return ResponseEntity.ok(new ApiResponse(true, "Service removed from your profile."));
    }

    @GetMapping("/me/availability")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<List<AvailabilityDTO>> getMyAvailability(
            Authentication authentication,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ResponseEntity.ok(providerService.getMyAvailability(authentication.getName(), date));
    }

    @PostMapping("/availability")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<List<AvailabilityDTO>> addAvailability(
            Authentication authentication,
            @Valid @RequestBody AvailabilityRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(providerService.addAvailability(authentication.getName(), request));
    }

    @DeleteMapping("/availability/{slotId}")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<ApiResponse> deleteAvailability(
            Authentication authentication,
            @PathVariable Long slotId
    ) {
        providerService.deleteAvailabilitySlot(authentication.getName(), slotId);
        return ResponseEntity.ok(new ApiResponse(true, "Availability slot deleted successfully."));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProviderDTO> getProviderById(@PathVariable Long id) {
        return ResponseEntity.ok(providerService.getProviderById(id));
    }

    @GetMapping("/{id}/availability")
    public ResponseEntity<List<AvailabilityDTO>> getPublicAvailability(
            @PathVariable Long id,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ResponseEntity.ok(providerService.getPublicAvailability(id, date));
    }
}
