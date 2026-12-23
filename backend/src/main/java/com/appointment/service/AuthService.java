package com.appointment.service;

import com.appointment.dto.AuthResponse;
import com.appointment.dto.LoginRequest;
import com.appointment.dto.RegisterRequest;
import com.appointment.dto.UserProfileDTO;
import com.appointment.entity.*;
import com.appointment.exception.BadRequestException;
import com.appointment.exception.ConflictException;
import com.appointment.exception.ResourceNotFoundException;
import com.appointment.repository.*;
import com.appointment.security.CustomUserDetailsService;
import com.appointment.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final ProviderRepository providerRepository;
    private final ServiceRepository serviceRepository;
    private final ProviderServiceRepository providerServiceRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final CustomUserDetailsService userDetailsService;
    private final JwtService jwtService;
    private final DtoMapper dtoMapper;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            ProviderRepository providerRepository,
            ServiceRepository serviceRepository,
            ProviderServiceRepository providerServiceRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            CustomUserDetailsService userDetailsService,
            JwtService jwtService,
            DtoMapper dtoMapper
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.providerRepository = providerRepository;
        this.serviceRepository = serviceRepository;
        this.providerServiceRepository = providerServiceRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.userDetailsService = userDetailsService;
        this.jwtService = jwtService;
        this.dtoMapper = dtoMapper;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with email '" + normalizedEmail + "' already exists.");
        }

        String requestedRole = request.getRole() == null ? "CUSTOMER" : request.getRole().trim().toUpperCase();
        RoleName roleName;
        if ("CUSTOMER".equals(requestedRole) || "ROLE_CUSTOMER".equals(requestedRole)) {
            roleName = RoleName.ROLE_CUSTOMER;
        } else if ("PROVIDER".equals(requestedRole) || "ROLE_PROVIDER".equals(requestedRole)) {
            roleName = RoleName.ROLE_PROVIDER;
            if (request.getSpecialization() == null || request.getSpecialization().isBlank()) {
                throw new BadRequestException("Specialization is required for provider registration.");
            }
        } else {
            throw new BadRequestException("Invalid role for public registration. Allowed roles: CUSTOMER, PROVIDER.");
        }

        Role role = roleRepository.findByName(roleName)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleName));

        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setPhone(trimOrNull(request.getPhone()));
        user.setAddress(trimOrNull(request.getAddress()));
        user.setRole(role);
        user.setActive(true);
        user = userRepository.save(user);

        Provider provider = null;
        if (roleName == RoleName.ROLE_PROVIDER) {
            provider = new Provider();
            provider.setUser(user);
            provider.setSpecialization(request.getSpecialization().trim());
            provider.setBio(trimOrNull(request.getBio()));
            provider.setExperienceYears(request.getExperienceYears() != null ? Math.max(0, request.getExperienceYears()) : 0);
            provider.setQualification(trimOrNull(request.getQualification()));
            provider.setClinicName(trimOrNull(request.getClinicName()));
            provider.setAddress(trimOrNull(request.getAddress()));
            provider.setCity(trimOrNull(request.getCity()));
            provider.setConsultationFee(request.getConsultationFee() != null ? request.getConsultationFee() : BigDecimal.ZERO);
            provider.setStatus(ProviderStatus.PENDING);
            provider.setRating(new BigDecimal("4.50"));
            provider = providerRepository.save(provider);

            if (request.getServiceIds() != null && !request.getServiceIds().isEmpty()) {
                for (Long serviceId : request.getServiceIds()) {
                    ServiceItem service = serviceRepository.findById(serviceId)
                            .orElseThrow(() -> new ResourceNotFoundException("Service not found with ID: " + serviceId));
                    if (!providerServiceRepository.existsByProviderIdAndServiceId(provider.getId(), service.getId())) {
                        ProviderService ps = new ProviderService();
                        ps.setProvider(provider);
                        ps.setService(service);
                        ps.setCustomPrice(service.getBasePrice());
                        ps.setCustomDurationMinutes(service.getDurationMinutes());
                        providerServiceRepository.save(ps);
                    }
                }
            }
        }

        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getEmail());
        String token = jwtService.generateToken(userDetails, user.getId(), user.getRole().getName().name());

        AuthResponse response = buildAuthResponse(user, provider, token);
        response.setMessage(roleName == RoleName.ROLE_PROVIDER
                ? "Provider registered successfully. Your profile is pending admin approval."
                : "Registration successful! Welcome to BookEase.");
        return response;
    }

    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.getPassword())
        );

        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        Provider provider = providerRepository.findByUserId(user.getId()).orElse(null);
        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getEmail());
        String token = jwtService.generateToken(userDetails, user.getId(), user.getRole().getName().name());

        AuthResponse response = buildAuthResponse(user, provider, token);
        response.setMessage("Login successful.");
        return response;
    }

    public UserProfileDTO getCurrentUser(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Provider provider = providerRepository.findByUserId(user.getId()).orElse(null);
        return dtoMapper.toUserProfileDTO(user, provider);
    }

    private AuthResponse buildAuthResponse(User user, Provider provider, String token) {
        AuthResponse response = new AuthResponse();
        response.setToken(token);
        response.setUserId(user.getId());
        response.setFullName(user.getFullName());
        response.setEmail(user.getEmail());
        response.setRole(user.getRole().getName().name());
        if (provider != null) {
            response.setProviderId(provider.getId());
            response.setProviderStatus(provider.getStatus().name());
        }
        return response;
    }

    private String trimOrNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
