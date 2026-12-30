package com.civicpulse.repo;

import com.civicpulse.model.*;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {
    List<Complaint> findByReporterId(Long reporterId);
    List<Complaint> findByAssigneeId(Long assigneeId);
    List<Complaint> findByOrganisationId(Long organisationId);
    long countByAssigneeIdAndStatusIn(Long assigneeId, List<Status> statuses);
}
