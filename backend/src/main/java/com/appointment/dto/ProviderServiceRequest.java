package com.appointment.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public class ProviderServiceRequest {

    @NotNull(message = "Service ID is required")
    private Long serviceId;

    @DecimalMin(value = "0.0", inclusive = true, message = "Custom price cannot be negative")
    private BigDecimal customPrice;

    @Min(value = 10, message = "Custom duration must be at least 10 minutes")
    private Integer customDurationMinutes;

    public Long getServiceId() {
        return serviceId;
    }

    public void setServiceId(Long serviceId) {
        this.serviceId = serviceId;
    }

    public BigDecimal getCustomPrice() {
        return customPrice;
    }

    public void setCustomPrice(BigDecimal customPrice) {
        this.customPrice = customPrice;
    }

    public Integer getCustomDurationMinutes() {
        return customDurationMinutes;
    }

    public void setCustomDurationMinutes(Integer customDurationMinutes) {
        this.customDurationMinutes = customDurationMinutes;
    }
}
