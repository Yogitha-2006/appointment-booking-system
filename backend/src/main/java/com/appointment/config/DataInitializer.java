package com.appointment.config;

import com.appointment.entity.*;
import com.appointment.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/**
 * Safely seeds initial roles, demo users (with real BCrypt hashes), services,
 * providers, and future availability slots when the database starts empty.
 * Never overwrites or duplicates existing user data on restart.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final ProviderRepository providerRepository;
    private final ServiceRepository serviceRepository;
    private final ProviderServiceRepository providerServiceRepository;
    private final AvailabilityRepository availabilityRepository;
    private final AppointmentRepository appointmentRepository;
    private final PasswordEncoder passwordEncoder;
    private final boolean seedEnabled;

    public DataInitializer(
            RoleRepository roleRepository,
            UserRepository userRepository,
            ProviderRepository providerRepository,
            ServiceRepository serviceRepository,
            ProviderServiceRepository providerServiceRepository,
            AvailabilityRepository availabilityRepository,
            AppointmentRepository appointmentRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.seed.enabled:true}") boolean seedEnabled
    ) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.providerRepository = providerRepository;
        this.serviceRepository = serviceRepository;
        this.providerServiceRepository = providerServiceRepository;
        this.availabilityRepository = availabilityRepository;
        this.appointmentRepository = appointmentRepository;
        this.passwordEncoder = passwordEncoder;
        this.seedEnabled = seedEnabled;
    }

    @Override
    @Transactional
    public void run(String... args) {
        // Always ensure core roles exist
        Role customerRole = ensureRole(RoleName.ROLE_CUSTOMER, "Customer who can browse services and book appointments");
        Role providerRole = ensureRole(RoleName.ROLE_PROVIDER, "Service provider who manages availability and bookings");
        Role adminRole = ensureRole(RoleName.ROLE_ADMIN, "Administrator who manages the entire platform");

        if (!seedEnabled || userRepository.count() > 0) {
            return;
        }

        log.info("Database is empty. Seeding initial demo records with BCrypt-hashed passwords...");

        // Services
        ServiceItem s1 = createService("General Health Consultation", "Healthcare",
                "Comprehensive medical checkup, diagnosis, and personalized treatment plan.", 30, "500.00");
        ServiceItem s2 = createService("Dental Checkup & Cleaning", "Healthcare",
                "Routine oral examination, plaque removal, and preventive dental guidance.", 45, "800.00");
        ServiceItem s3 = createService("Dermatology Consultation", "Healthcare",
                "Evaluation and personalized care for skin, hair, and nail conditions.", 30, "700.00");
        ServiceItem s4 = createService("Legal Advisory Session", "Legal",
                "One-on-one consultation covering contracts, property, and civil matters.", 60, "1500.00");
        ServiceItem s5 = createService("Career & Resume Mentoring", "Consulting",
                "Personalized career planning, resume review, and interview coaching.", 45, "600.00");
        ServiceItem s6 = createService("Tax & Financial Planning", "Finance",
                "Income tax filing review, investment strategy, and financial advisory.", 60, "1200.00");
        ServiceItem s7 = createService("Physiotherapy Session", "Healthcare",
                "Targeted rehabilitation exercises and pain-relief manual therapy.", 45, "650.00");
        ServiceItem s8 = createService("Academic Tutoring Session", "Education",
                "Focused mentoring for B.Tech Computer Science, Java, and DBMS topics.", 60, "400.00");

        // Admin
        createUser("System Administrator", "admin@bookease.com", "Admin@123", "9876543210",
                "HQ Tower, Madhapur, Hyderabad", adminRole);

        // Providers
        User uArjun = createUser("Dr. Arjun Reddy", "dr.arjun@bookease.com", "Provider@123", "9848011122",
                "Jubilee Hills, Hyderabad", providerRole);
        Provider pArjun = createProvider(uArjun, "General Physician",
                "Senior internal medicine specialist with 11+ years of experience in preventive healthcare and wellness.",
                11, "MBBS, MD (General Medicine)", "Apollo Wellness Center", "Plot 24, Jubilee Hills",
                "Hyderabad", "500.00", ProviderStatus.APPROVED, "4.85");
        linkService(pArjun, s1, "500.00", 30);
        linkService(pArjun, s7, "650.00", 45);

        User uPriya = createUser("Dr. Priya Nair", "dr.priya@bookease.com", "Provider@123", "9848033344",
                "Indiranagar, Bengaluru", providerRole);
        Provider pPriya = createProvider(uPriya, "Dentist & Dermatologist",
                "Dental and aesthetic specialist dedicated to comfortable, painless procedures and preventive care.",
                8, "BDS, MDS", "SmileCare & Skin Clinic", "100 Feet Road, Indiranagar",
                "Bengaluru", "800.00", ProviderStatus.APPROVED, "4.90");
        linkService(pPriya, s2, "800.00", 45);
        linkService(pPriya, s3, "750.00", 30);

        User uRahul = createUser("Rahul Sharma", "rahul.tech@bookease.com", "Provider@123", "9848055566",
                "Gachibowli, Hyderabad", providerRole);
        Provider pRahul = createProvider(uRahul, "Career Mentor & Educator",
                "Former staff software engineer helping students excel in Java Full Stack, system design, and interviews.",
                9, "M.Tech (CSE), IIT Madras", "TechHub Mentoring Studio", "Financial District, Gachibowli",
                "Hyderabad", "600.00", ProviderStatus.APPROVED, "4.75");
        linkService(pRahul, s5, "600.00", 45);
        linkService(pRahul, s8, "450.00", 60);

        User uMeera = createUser("Adv. Meera Iyer", "meera.law@bookease.com", "Provider@123", "9848077788",
                "T. Nagar, Chennai", providerRole);
        Provider pMeera = createProvider(uMeera, "Corporate & Civil Advocate",
                "Practicing advocate advising individuals and startups on contracts, property documentation, and tax.",
                12, "LL.B, LL.M", "Iyer Legal Chambers", "North Usman Road, T. Nagar",
                "Chennai", "1500.00", ProviderStatus.APPROVED, "4.80");
        linkService(pMeera, s4, "1500.00", 60);
        linkService(pMeera, s6, "1200.00", 60);

        // One pending provider so the Admin approval workflow is immediately demonstrable
        User uVikram = createUser("Dr. Vikram Patel", "vikram.patel@bookease.com", "Provider@123", "9848099900",
                "Koramangala, Bengaluru", providerRole);
        Provider pVikram = createProvider(uVikram, "Physiotherapist",
                "Sports injury rehabilitation and posture therapy specialist awaiting platform verification.",
                6, "BPT, MPT (Ortho)", "ActiveMotion Physio Hub", "4th Block, Koramangala",
                "Bengaluru", "700.00", ProviderStatus.PENDING, "4.60");
        linkService(pVikram, s7, "700.00", 45);

        // Customers
        User cAnanya = createUser("Ananya Rao", "ananya@bookease.com", "Customer@123", "9123456780",
                "Road No. 12, Banjara Hills, Hyderabad", customerRole);
        User cKarthik = createUser("Karthik Verma", "karthik@bookease.com", "Customer@123", "9123456781",
                "HSR Layout, Bengaluru", customerRole);

        // Generate upcoming availability slots for the next 5 days for approved providers
        LocalDate tomorrow = LocalDate.now().plusDays(1);
        Availability slotConfirmed = null;
        Availability slotPending = null;

        for (int day = 0; day < 5; day++) {
            LocalDate date = tomorrow.plusDays(day);
            Availability a1 = createSlot(pArjun, date, LocalTime.of(9, 0), LocalTime.of(9, 30));
            createSlot(pArjun, date, LocalTime.of(10, 0), LocalTime.of(10, 30));
            createSlot(pArjun, date, LocalTime.of(11, 0), LocalTime.of(11, 30));
            createSlot(pArjun, date, LocalTime.of(14, 0), LocalTime.of(14, 30));

            createSlot(pPriya, date, LocalTime.of(10, 0), LocalTime.of(10, 45));
            Availability p1 = createSlot(pPriya, date, LocalTime.of(11, 30), LocalTime.of(12, 15));
            createSlot(pPriya, date, LocalTime.of(15, 0), LocalTime.of(15, 45));

            createSlot(pRahul, date, LocalTime.of(16, 0), LocalTime.of(16, 45));
            createSlot(pRahul, date, LocalTime.of(17, 0), LocalTime.of(18, 0));

            createSlot(pMeera, date, LocalTime.of(11, 0), LocalTime.of(12, 0));
            createSlot(pMeera, date, LocalTime.of(15, 0), LocalTime.of(16, 0));

            if (day == 0) {
                slotConfirmed = a1;
                slotPending = p1;
            }
        }

        // Seed 2 realistic appointments
        if (slotConfirmed != null) {
            slotConfirmed.setBooked(true);
            availabilityRepository.save(slotConfirmed);
            Appointment ap1 = new Appointment();
            ap1.setBookingReference("APT-DEMO-1001");
            ap1.setCustomer(cAnanya);
            ap1.setProvider(pArjun);
            ap1.setService(s1);
            ap1.setAvailability(slotConfirmed);
            ap1.setAppointmentDate(slotConfirmed.getAvailableDate());
            ap1.setStartTime(slotConfirmed.getStartTime());
            ap1.setEndTime(slotConfirmed.getEndTime());
            ap1.setStatus(AppointmentStatus.CONFIRMED);
            ap1.setNotes("Annual routine health checkup.");
            ap1.setTotalFee(new BigDecimal("500.00"));
            appointmentRepository.save(ap1);
        }

        if (slotPending != null) {
            slotPending.setBooked(true);
            availabilityRepository.save(slotPending);
            Appointment ap2 = new Appointment();
            ap2.setBookingReference("APT-DEMO-1002");
            ap2.setCustomer(cKarthik);
            ap2.setProvider(pPriya);
            ap2.setService(s2);
            ap2.setAvailability(slotPending);
            ap2.setAppointmentDate(slotPending.getAvailableDate());
            ap2.setStartTime(slotPending.getStartTime());
            ap2.setEndTime(slotPending.getEndTime());
            ap2.setStatus(AppointmentStatus.PENDING);
            ap2.setNotes("Tooth sensitivity check and scaling.");
            ap2.setTotalFee(new BigDecimal("800.00"));
            appointmentRepository.save(ap2);
        }

        log.info("Demo data seeded successfully.");
    }

    private Role ensureRole(RoleName name, String description) {
        return roleRepository.findByName(name)
                .orElseGet(() -> roleRepository.save(new Role(name, description)));
    }

    private User createUser(String fullName, String email, String rawPassword, String phone, String address, Role role) {
        User user = new User();
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setPhone(phone);
        user.setAddress(address);
        user.setRole(role);
        user.setActive(true);
        return userRepository.save(user);
    }

    private ServiceItem createService(String name, String category, String description, int duration, String price) {
        ServiceItem s = new ServiceItem();
        s.setName(name);
        s.setCategory(category);
        s.setDescription(description);
        s.setDurationMinutes(duration);
        s.setBasePrice(new BigDecimal(price));
        s.setActive(true);
        return serviceRepository.save(s);
    }

    private Provider createProvider(User user, String specialization, String bio, int exp,
                                    String qualification, String clinic, String address, String city,
                                    String fee, ProviderStatus status, String rating) {
        Provider p = new Provider();
        p.setUser(user);
        p.setSpecialization(specialization);
        p.setBio(bio);
        p.setExperienceYears(exp);
        p.setQualification(qualification);
        p.setClinicName(clinic);
        p.setAddress(address);
        p.setCity(city);
        p.setConsultationFee(new BigDecimal(fee));
        p.setStatus(status);
        p.setRating(new BigDecimal(rating));
        return providerRepository.save(p);
    }

    private void linkService(Provider provider, ServiceItem service, String customPrice, int customDuration) {
        ProviderService ps = new ProviderService();
        ps.setProvider(provider);
        ps.setService(service);
        ps.setCustomPrice(new BigDecimal(customPrice));
        ps.setCustomDurationMinutes(customDuration);
        providerServiceRepository.save(ps);
    }

    private Availability createSlot(Provider provider, LocalDate date, LocalTime start, LocalTime end) {
        Availability slot = new Availability();
        slot.setProvider(provider);
        slot.setAvailableDate(date);
        slot.setStartTime(start);
        slot.setEndTime(end);
        slot.setBooked(false);
        return availabilityRepository.save(slot);
    }
}
