package com.appointment.repository;

import com.appointment.entity.RoleName;
import com.appointment.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    long countByRoleName(RoleName roleName);
    List<User> findAllByOrderByCreatedAtDesc();
}
