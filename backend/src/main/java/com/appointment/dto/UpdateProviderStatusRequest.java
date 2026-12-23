package com.appointment.dto;

import jakarta.validation.constraints.NotBlank;

public class UpdateProviderStatusRequest {

    @NotBlank(message = "Provider status is required")
    private String status;

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
