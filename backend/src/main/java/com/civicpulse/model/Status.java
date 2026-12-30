package com.civicpulse.model;

import com.fasterxml.jackson.annotation.JsonCreator;

public enum Status {
    SUBMITTED("Submitted"), TRIAGED("Triaged"), ASSIGNED("Assigned"), IN_PROGRESS("In Progress"),
    RESOLVED("Resolved"), VERIFIED("Verified"), REOPENED("Reopened");

    public final String label;

    Status(String label) { this.label = label; }

    @JsonCreator
    public static Status from(String label) {
        for (Status s : values()) if (s.label.equalsIgnoreCase(label)) return s;
        throw new IllegalArgumentException("Unknown status: " + label);
    }
}
