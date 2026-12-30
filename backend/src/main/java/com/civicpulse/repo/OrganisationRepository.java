package com.civicpulse.repo;

import com.civicpulse.model.*;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrganisationRepository extends JpaRepository<Organisation, Long> {

    boolean existsByNameIgnoreCase(String name);

    boolean existsByShortCodeIgnoreCase(String shortCode);

    Optional<Organisation> findByNameIgnoreCase(String name);
}