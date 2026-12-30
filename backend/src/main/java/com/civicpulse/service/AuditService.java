package com.civicpulse.service;

import com.civicpulse.model.AuditLog;
import com.civicpulse.model.User;
import com.civicpulse.repo.AuditLogRepository;
import java.time.Instant;
import org.springframework.stereotype.Service;

@Service
public class AuditService {
    private final AuditLogRepository logs;

    public AuditService(AuditLogRepository logs) { this.logs = logs; }

    /** Rows are only ever added: nothing in the application edits or deletes them. */
    public void record(User actor, Long orgId, String action, String entity, String ref, String oldValue, String newValue) {
        AuditLog log = new AuditLog();
        log.setOrganisationId(orgId);
        log.setActor(actor.getName());
        log.setActorRole(actor.getRole().label);
        log.setAction(action);
        log.setEntity(entity);
        log.setEntityRef(ref);
        log.setOldValue(oldValue);
        log.setNewValue(newValue);
        log.setCreatedAt(Instant.now());
        logs.save(log);
    }
}
