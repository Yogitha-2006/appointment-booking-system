package com.appointment.controller;

import com.appointment.dto.ApiResponse;
import com.appointment.dto.ContactRequest;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/contact")
public class ContactController {

    private static final Logger log = LoggerFactory.getLogger(ContactController.class);

    @PostMapping
    public ResponseEntity<ApiResponse> submitInquiry(@Valid @RequestBody ContactRequest request) {
        log.info("Contact inquiry received from {} <{}> - Subject: {}",
                request.getName(), request.getEmail(), request.getSubject());
        return ResponseEntity.ok(new ApiResponse(
                true,
                "Thank you, " + request.getName().trim() + "! Your inquiry has been received. Our support team will respond shortly."
        ));
    }
}
