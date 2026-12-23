-- ============================================================
-- Appointment Booking Management System
-- Sample Seed Data (MySQL 8.0+)
-- Note: Password hashes below are BCrypt ($2a$10$) encoded.
-- Demo passwords for manual reference:
--   admin@bookease.com     -> Admin@123
--   dr.arjun@bookease.com  -> Provider@123
--   dr.priya@bookease.com  -> Provider@123
--   rahul.tech@bookease.com-> Provider@123
--   meera.law@bookease.com -> Provider@123
--   ananya@bookease.com    -> Customer@123
--   karthik@bookease.com   -> Customer@123
-- Note: The Spring Boot DataInitializer also safely seeds
-- valid runtime-encoded BCrypt users & dynamic future slots
-- if the database starts empty.
-- ============================================================

USE appointment_booking_db;

-- 1. ROLES
INSERT IGNORE INTO roles (id, name, description) VALUES
    (1, 'ROLE_CUSTOMER', 'Customer who can browse services and book appointments'),
    (2, 'ROLE_PROVIDER', 'Service provider who manages availability and bookings'),
    (3, 'ROLE_ADMIN', 'Administrator who manages the entire platform');

-- 2. SERVICES
INSERT IGNORE INTO services (id, name, category, description, duration_minutes, base_price, active) VALUES
    (1, 'General Health Consultation', 'Healthcare', 'Comprehensive medical checkup, diagnosis, and personalized treatment plan.', 30, 500.00, TRUE),
    (2, 'Dental Checkup & Cleaning', 'Healthcare', 'Routine oral examination, plaque removal, and preventive dental guidance.', 45, 800.00, TRUE),
    (3, 'Dermatology Consultation', 'Healthcare', 'Evaluation and care for skin, hair, and nail conditions.', 30, 700.00, TRUE),
    (4, 'Legal Advisory Session', 'Legal', 'One-on-one consultation covering contracts, property, and civil matters.', 60, 1500.00, TRUE),
    (5, 'Career & Resume Mentoring', 'Consulting', 'Personalized career planning, resume review, and interview coaching.', 45, 600.00, TRUE),
    (6, 'Tax & Financial Planning', 'Finance', 'Income tax filing review, investment strategy, and financial advisory.', 60, 1200.00, TRUE),
    (7, 'Physiotherapy Session', 'Healthcare', 'Targeted rehabilitation exercises and pain-relief manual therapy.', 45, 650.00, TRUE),
    (8, 'Academic Tutoring Session', 'Education', 'Focused mentoring for B.Tech Computer Science, Java, and DBMS topics.', 60, 400.00, TRUE);

-- 3. USERS (BCrypt hashes generated via Spring Security BCryptPasswordEncoder)
-- To keep sample_data.sql valid even if imported standalone, you can run the
-- Spring Boot backend once so DataInitializer verifies/hashes passwords, OR
-- replace the hash strings below with real BCrypt hashes if importing standalone.
INSERT IGNORE INTO users (id, full_name, email, password, phone, address, role_id, active) VALUES
    (1, 'System Administrator', 'admin@bookease.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '9876543210', 'HQ Tower, Madhapur, Hyderabad', 3, TRUE),
    (2, 'Dr. Arjun Reddy', 'dr.arjun@bookease.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '9848011122', 'Apollo Wellness Center, Jubilee Hills, Hyderabad', 2, TRUE),
    (3, 'Dr. Priya Nair', 'dr.priya@bookease.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '9848033344', 'SmileCare Clinic, Indiranagar, Bengaluru', 2, TRUE),
    (4, 'Rahul Sharma', 'rahul.tech@bookease.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '9848055566', 'TechHub Studio, Gachibowli, Hyderabad', 2, TRUE),
    (5, 'Adv. Meera Iyer', 'meera.law@bookease.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '9848077788', 'Chambers 4B, T. Nagar, Chennai', 2, TRUE),
    (6, 'Ananya Rao', 'ananya@bookease.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '9123456780', 'Road No. 12, Banjara Hills, Hyderabad', 1, TRUE),
    (7, 'Karthik Verma', 'karthik@bookease.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '9123456781', 'HSR Layout, Bengaluru', 1, TRUE);

-- 4. PROVIDERS
INSERT IGNORE INTO providers (id, user_id, specialization, bio, experience_years, qualification, clinic_name, address, city, consultation_fee, status, rating) VALUES
    (1, 2, 'General Physician', 'Senior internal medicine specialist with 10+ years of experience in preventive healthcare and chronic disease management.', 11, 'MBBS, MD (General Medicine)', 'Apollo Wellness Center', 'Plot 24, Jubilee Hills', 'Hyderabad', 500.00, 'APPROVED', 4.85),
    (2, 3, 'Dentist & Dermatologist', 'Friendly dental and aesthetic specialist dedicated to painless procedures and long-term preventive care.', 8, 'BDS, MDS', 'SmileCare & Skin Clinic', '100 Feet Road, Indiranagar', 'Bengaluru', 800.00, 'APPROVED', 4.90),
    (3, 4, 'Career Mentor & Educator', 'Former staff software engineer helping students and professionals excel in Java Full Stack, system design, and placements.', 9, 'M.Tech (CSE), IIT Madras', 'TechHub Mentoring Studio', 'Financial District, Gachibowli', 'Hyderabad', 600.00, 'APPROVED', 4.75),
    (4, 5, 'Corporate & Civil Advocate', 'Practicing advocate advising individuals and startups on contracts, property documentation, and tax compliance.', 12, 'LL.B, LL.M', 'Iyer Legal Chambers', 'North Usman Road, T. Nagar', 'Chennai', 1500.00, 'APPROVED', 4.80);

-- 5. PROVIDER_SERVICES
INSERT IGNORE INTO provider_services (id, provider_id, service_id, custom_price, custom_duration_minutes) VALUES
    (1, 1, 1, 500.00, 30),
    (2, 1, 7, 650.00, 45),
    (3, 2, 2, 800.00, 45),
    (4, 2, 3, 750.00, 30),
    (5, 3, 5, 600.00, 45),
    (6, 3, 8, 450.00, 60),
    (7, 4, 4, 1500.00, 60),
    (8, 4, 6, 1200.00, 60);

-- 6. AVAILABILITY (Relative to import date using CURDATE())
INSERT IGNORE INTO availability (provider_id, available_date, start_time, end_time, is_booked) VALUES
    (1, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '09:00:00', '09:30:00', TRUE),
    (1, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '10:00:00', '10:30:00', FALSE),
    (1, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '11:00:00', '11:30:00', FALSE),
    (1, DATE_ADD(CURDATE(), INTERVAL 2 DAY), '14:00:00', '14:30:00', FALSE),
    (2, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '10:00:00', '10:45:00', FALSE),
    (2, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '11:30:00', '12:15:00', TRUE),
    (2, DATE_ADD(CURDATE(), INTERVAL 2 DAY), '15:00:00', '15:45:00', FALSE),
    (3, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '16:00:00', '16:45:00', FALSE),
    (3, DATE_ADD(CURDATE(), INTERVAL 2 DAY), '17:00:00', '18:00:00', FALSE),
    (4, DATE_ADD(CURDATE(), INTERVAL 2 DAY), '11:00:00', '12:00:00', FALSE),
    (4, DATE_ADD(CURDATE(), INTERVAL 3 DAY), '15:00:00', '16:00:00', FALSE);

-- 7. SAMPLE APPOINTMENTS
INSERT IGNORE INTO appointments (booking_reference, customer_id, provider_id, service_id, availability_id, appointment_date, start_time, end_time, status, notes, total_fee)
SELECT 'APT-DEMO-1001', 6, 1, 1, a.id, a.available_date, a.start_time, a.end_time, 'CONFIRMED', 'Annual routine health checkup.', 500.00
FROM availability a
WHERE a.provider_id = 1 AND a.available_date = DATE_ADD(CURDATE(), INTERVAL 1 DAY) AND a.start_time = '09:00:00'
LIMIT 1;

INSERT IGNORE INTO appointments (booking_reference, customer_id, provider_id, service_id, availability_id, appointment_date, start_time, end_time, status, notes, total_fee)
SELECT 'APT-DEMO-1002', 7, 2, 2, a.id, a.available_date, a.start_time, a.end_time, 'PENDING', 'Sensitivity check and scaling.', 800.00
FROM availability a
WHERE a.provider_id = 2 AND a.available_date = DATE_ADD(CURDATE(), INTERVAL 1 DAY) AND a.start_time = '11:30:00'
LIMIT 1;
