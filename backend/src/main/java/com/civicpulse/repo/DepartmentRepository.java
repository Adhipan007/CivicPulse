package com.civicpulse.repo;

import com.civicpulse.model.*;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DepartmentRepository extends JpaRepository<Department, Long> {
    boolean existsByOrganisationIdAndNameIgnoreCase(Long organisationId, String name);
    Optional<Department> findByOrganisationIdAndNameIgnoreCase(Long organisationId, String name);
    List<Department> findByOrganisationId(Long organisationId);
}
