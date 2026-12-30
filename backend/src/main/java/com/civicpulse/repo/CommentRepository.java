package com.civicpulse.repo;

import com.civicpulse.model.*;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CommentRepository extends JpaRepository<Comment, Long> {
    List<Comment> findByComplaintIdInOrderByCreatedAtAscIdAsc(List<Long> complaintIds);
}
