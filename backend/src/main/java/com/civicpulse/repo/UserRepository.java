package com.civicpulse.repo;

import com.civicpulse.model.*;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByPhone(String phone);
    boolean existsByOrganisationIdAndNameIgnoreCaseAndRoleIn(Long organisationId, String name, List<Role> roles);
    List<User> findByOrganisationIdAndRole(Long organisationId, Role role);
}
