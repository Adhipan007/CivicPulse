package com.civicpulse.model;

public enum Role {
    ADMINISTRATOR("Administrator"),
    MANAGER("Department Manager"),
    OFFICER("Field Officer"),
    RESIDENT("Resident");

    /** The name the frontend uses. */
    public final String label;

    Role(String label) { this.label = label; }
}
