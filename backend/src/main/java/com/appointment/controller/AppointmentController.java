package com.appointment.controller;

import com.appointment.dto.AppointmentDTO;
import com.appointment.dto.CreateAppointmentRequest;
import com.appointment.dto.UpdateAppointmentStatusRequest;
import com.appointment.service.AppointmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentService appointmentService;

    public AppointmentController(AppointmentService appointmentService) {
        this.appointmentService = appointmentService;
    }

    @PostMapping
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<AppointmentDTO> bookAppointment(
            Authentication authentication,
            @Valid @RequestBody CreateAppointmentRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(appointmentService.bookAppointment(authentication.getName(), request));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<AppointmentDTO>> getMyAppointments(Authentication authentication) {
        return ResponseEntity.ok(appointmentService.getCustomerAppointments(authentication.getName()));
    }

    @GetMapping("/provider")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<List<AppointmentDTO>> getProviderAppointments(Authentication authentication) {
        return ResponseEntity.ok(appointmentService.getProviderAppointments(authentication.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AppointmentDTO> getById(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(appointmentService.getAppointmentById(id, authentication.getName()));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<AppointmentDTO> updateStatus(
            @PathVariable Long id,
            Authentication authentication,
            @Valid @RequestBody UpdateAppointmentStatusRequest request
    ) {
        return ResponseEntity.ok(appointmentService.updateStatus(id, authentication.getName(), request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<AppointmentDTO> cancelAppointment(
            @PathVariable Long id,
            @RequestParam(required = false) String reason,
            Authentication authentication
    ) {
        return ResponseEntity.ok(appointmentService.cancelOrDelete(id, authentication.getName(), reason));
    }
}
