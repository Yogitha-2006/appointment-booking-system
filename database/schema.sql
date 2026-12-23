-- ============================================================
-- Appointment Booking Management System
-- Database Schema (MySQL 8.0+)
-- Database Name: appointment_booking_db
-- ============================================================

CREATE DATABASE IF NOT EXISTS appointment_booking_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE appointment_booking_db;

-- Drop tables in reverse dependency order for clean re-import
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS appointments;
DROP TABLE IF EXISTS availability;
DROP TABLE IF EXISTS provider_services;
DROP TABLE IF EXISTS services;
DROP TABLE IF EXISTS providers;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- 1. ROLES TABLE
-- Stores system roles: ROLE_CUSTOMER, ROLE_PROVIDER, ROLE_ADMIN
-- ============================================================
CREATE TABLE roles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(200) NULL
) ENGINE=InnoDB;

-- ============================================================
-- 2. USERS TABLE
-- Stores all registered accounts (Customers, Providers, Admins)
-- Passwords are stored exclusively as BCrypt hashes
-- ============================================================
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NULL,
    address VARCHAR(255) NULL,
    role_id BIGINT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_role
        FOREIGN KEY (role_id) REFERENCES roles(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_users_email (email),
    INDEX idx_users_role (role_id),
    INDEX idx_users_active (active)
) ENGINE=InnoDB;

-- ============================================================
-- 3. PROVIDERS TABLE
-- Extended profile details for users with ROLE_PROVIDER
-- ============================================================
CREATE TABLE providers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    specialization VARCHAR(120) NOT NULL,
    bio TEXT NULL,
    experience_years INT NOT NULL DEFAULT 0,
    qualification VARCHAR(150) NULL,
    clinic_name VARCHAR(150) NULL,
    address VARCHAR(255) NULL,
    city VARCHAR(100) NULL,
    consultation_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    status ENUM('PENDING', 'APPROVED', 'DEACTIVATED') NOT NULL DEFAULT 'PENDING',
    rating DECIMAL(3, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_providers_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    INDEX idx_providers_status (status),
    INDEX idx_providers_city (city),
    INDEX idx_providers_specialization (specialization)
) ENGINE=InnoDB;

-- ============================================================
-- 4. SERVICES TABLE
-- Master catalog of bookable services
-- ============================================================
CREATE TABLE services (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    category VARCHAR(80) NOT NULL,
    description TEXT NULL,
    duration_minutes INT NOT NULL DEFAULT 30,
    base_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_services_category (category),
    INDEX idx_services_active (active)
) ENGINE=InnoDB;

-- ============================================================
-- 5. PROVIDER_SERVICES TABLE
-- Many-to-many join table linking providers to services they offer
-- ============================================================
CREATE TABLE provider_services (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    provider_id BIGINT NOT NULL,
    service_id BIGINT NOT NULL,
    custom_price DECIMAL(10, 2) NULL,
    custom_duration_minutes INT NULL,
    CONSTRAINT fk_ps_provider
        FOREIGN KEY (provider_id) REFERENCES providers(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_ps_service
        FOREIGN KEY (service_id) REFERENCES services(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT uk_provider_service UNIQUE (provider_id, service_id),
    INDEX idx_ps_provider (provider_id),
    INDEX idx_ps_service (service_id)
) ENGINE=InnoDB;

-- ============================================================
-- 6. AVAILABILITY TABLE
-- Specific bookable date/time slots created by providers
-- ============================================================
CREATE TABLE availability (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    provider_id BIGINT NOT NULL,
    available_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_booked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_availability_provider
        FOREIGN KEY (provider_id) REFERENCES providers(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT uk_provider_slot
        UNIQUE (provider_id, available_date, start_time, end_time),
    CONSTRAINT chk_availability_time
        CHECK (end_time > start_time),
    INDEX idx_availability_provider_date (provider_id, available_date),
    INDEX idx_availability_booked (is_booked)
) ENGINE=InnoDB;

-- ============================================================
-- 7. APPOINTMENTS TABLE
-- Stores customer bookings linked to availability slots
-- ============================================================
CREATE TABLE appointments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    booking_reference VARCHAR(30) NOT NULL UNIQUE,
    customer_id BIGINT NOT NULL,
    provider_id BIGINT NOT NULL,
    service_id BIGINT NOT NULL,
    availability_id BIGINT NOT NULL,
    appointment_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status ENUM('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED')
        NOT NULL DEFAULT 'PENDING',
    notes TEXT NULL,
    cancellation_reason VARCHAR(255) NULL,
    total_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_appointments_customer
        FOREIGN KEY (customer_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_appointments_provider
        FOREIGN KEY (provider_id) REFERENCES providers(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_appointments_service
        FOREIGN KEY (service_id) REFERENCES services(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_appointments_availability
        FOREIGN KEY (availability_id) REFERENCES availability(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_appointments_customer (customer_id),
    INDEX idx_appointments_provider (provider_id),
    INDEX idx_appointments_service (service_id),
    INDEX idx_appointments_date (appointment_date),
    INDEX idx_appointments_status (status),
    INDEX idx_appointments_provider_slot (provider_id, appointment_date, start_time)
) ENGINE=InnoDB;
