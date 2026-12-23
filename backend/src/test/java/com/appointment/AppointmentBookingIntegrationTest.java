package com.appointment;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class AppointmentBookingIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private static String customerToken;
    private static String providerToken;
    private static String adminToken;
    private static Long createdProviderId;
    private static Long createdServiceId;
    private static Long slotId;
    private static Long appointmentId;

    @Test
    @Order(1)
    void testCustomerRegistrationAndDuplicatePrevention() throws Exception {
        Map<String, Object> body = Map.of(
                "fullName", "Test Student",
                "email", "student.test@bookease.com",
                "password", "Test@123",
                "phone", "9876501234",
                "address", "Hyderabad",
                "role", "CUSTOMER"
        );

        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("ROLE_CUSTOMER"))
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.password").doesNotExist())
                .andReturn();

        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        customerToken = json.get("token").asText();

        // Duplicate email must be rejected with 409 Conflict
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isConflict());
    }

    @Test
    @Order(2)
    void testAdminCannotBeSelfRegistered() throws Exception {
        Map<String, Object> body = Map.of(
                "fullName", "Sneaky User",
                "email", "sneaky@bookease.com",
                "password", "Test@123",
                "role", "ADMIN"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @Order(3)
    void testProviderRegistrationAndAdminLoginAndApproval() throws Exception {
        Map<String, Object> providerReg = Map.of(
                "fullName", "Dr. Test Provider",
                "email", "dr.test@bookease.com",
                "password", "Provider@123",
                "phone", "9988776655",
                "role", "PROVIDER",
                "specialization", "Cardiologist",
                "experienceYears", 7,
                "clinicName", "HeartCare Test Clinic",
                "city", "Hyderabad",
                "consultationFee", 900
        );

        MvcResult provRes = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(providerReg)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("ROLE_PROVIDER"))
                .andExpect(jsonPath("$.providerStatus").value("PENDING"))
                .andReturn();

        JsonNode provJson = objectMapper.readTree(provRes.getResponse().getContentAsString());
        providerToken = provJson.get("token").asText();
        createdProviderId = provJson.get("providerId").asLong();

        // Admin login using seeded BCrypt account
        MvcResult adminRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "admin@bookease.com",
                                "password", "Admin@123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ROLE_ADMIN"))
                .andReturn();

        adminToken = objectMapper.readTree(adminRes.getResponse().getContentAsString()).get("token").asText();

        // Admin approves provider
        mockMvc.perform(put("/api/admin/providers/" + createdProviderId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "APPROVED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));
    }

    @Test
    @Order(4)
    void testServiceCreationAndAvailabilityCreation() throws Exception {
        // Provider creates a service (auto-linked to provider)
        MvcResult svcRes = mockMvc.perform(post("/api/services")
                        .header("Authorization", "Bearer " + providerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "ECG & Cardiac Review",
                                "category", "Healthcare",
                                "description", "Electrocardiogram test and doctor consultation.",
                                "durationMinutes", 30,
                                "basePrice", 900.00
                        ))))
                .andExpect(status().isCreated())
                .andReturn();

        createdServiceId = objectMapper.readTree(svcRes.getResponse().getContentAsString()).get("id").asLong();

        // Past date must be rejected
        mockMvc.perform(post("/api/providers/availability")
                        .header("Authorization", "Bearer " + providerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "availableDate", LocalDate.now().minusDays(1).toString(),
                                "startTime", "10:00",
                                "endTime", "10:30"
                        ))))
                .andExpect(status().isBadRequest());

        // Create two 30-min slots for 3 days ahead
        String targetDate = LocalDate.now().plusDays(3).toString();
        MvcResult slotRes = mockMvc.perform(post("/api/providers/availability")
                        .header("Authorization", "Bearer " + providerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "availableDate", targetDate,
                                "startTime", "10:00",
                                "endTime", "11:00",
                                "slotDurationMinutes", 30
                        ))))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode slots = objectMapper.readTree(slotRes.getResponse().getContentAsString());
        assertThat(slots).hasSize(2);
        slotId = slots.get(0).get("id").asLong();
    }

    @Test
    @Order(5)
    void testBookingDoubleBookingPreventionAndCancellationSlotRelease() throws Exception {
        Map<String, Object> bookingReq = Map.of(
                "providerId", createdProviderId,
                "serviceId", createdServiceId,
                "availabilityId", slotId,
                "notes", "Routine cardiac check"
        );

        // First booking succeeds
        MvcResult bookRes = mockMvc.perform(post("/api/appointments")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(bookingReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.bookingReference").isNotEmpty())
                .andReturn();

        appointmentId = objectMapper.readTree(bookRes.getResponse().getContentAsString()).get("id").asLong();

        // Double booking same slot must fail with 409 Conflict
        mockMvc.perform(post("/api/appointments")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(bookingReq)))
                .andExpect(status().isConflict());

        // Customer cancels appointment -> slot must be released
        mockMvc.perform(put("/api/appointments/" + appointmentId + "/status")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "status", "CANCELLED",
                                "reason", "Schedule conflict"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        // Re-booking the released slot succeeds
        MvcResult rebookRes = mockMvc.perform(post("/api/appointments")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(bookingReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();

        appointmentId = objectMapper.readTree(rebookRes.getResponse().getContentAsString()).get("id").asLong();
    }

    @Test
    @Order(6)
    void testProviderApprovalCompletionAndRbac() throws Exception {
        // Customer CANNOT confirm their own appointment
        mockMvc.perform(put("/api/appointments/" + appointmentId + "/status")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "CONFIRMED"))))
                .andExpect(status().isForbidden());

        // Customer CANNOT access admin dashboard
        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());

        // Unauthenticated user CANNOT access customer appointments
        mockMvc.perform(get("/api/appointments/my"))
                .andExpect(status().isUnauthorized());

        // Provider confirms appointment
        mockMvc.perform(put("/api/appointments/" + appointmentId + "/status")
                        .header("Authorization", "Bearer " + providerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "CONFIRMED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));

        // Provider marks appointment as completed
        mockMvc.perform(put("/api/appointments/" + appointmentId + "/status")
                        .header("Authorization", "Bearer " + providerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "COMPLETED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        // Admin dashboard returns real database counts (passwords never exposed)
        mockMvc.perform(get("/api/admin/users")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].password").doesNotExist());

        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCustomers").isNumber())
                .andExpect(jsonPath("$.totalProviders").isNumber())
                .andExpect(jsonPath("$.completedAppointments").value(1));
    }
}
