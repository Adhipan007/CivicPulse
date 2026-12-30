package com.civicpulse.repo;

import com.civicpulse.model.*;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HistoryEntryRepository extends JpaRepository<HistoryEntry, Long> {
    List<HistoryEntry> findByComplaintIdInOrderByCreatedAtAscIdAsc(List<Long> complaintIds);
}
