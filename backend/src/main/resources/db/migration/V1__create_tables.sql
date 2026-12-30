
CREATE TABLE organisations (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(150) NOT NULL UNIQUE,
    short_code  VARCHAR(20) NOT NULL UNIQUE,
    city        VARCHAR(100) NOT NULL
);

CREATE TABLE departments (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    organisation_id  BIGINT NOT NULL,
    name             VARCHAR(100) NOT NULL,
    categories       VARCHAR(500) NOT NULL,

    UNIQUE (organisation_id, name),

    FOREIGN KEY (organisation_id)
        REFERENCES organisations(id)
);

CREATE TABLE users (
    id                    BIGINT AUTO_INCREMENT PRIMARY KEY,
    organisation_id       BIGINT NOT NULL,
    department_id         BIGINT NULL,
    name                  VARCHAR(100) NOT NULL,
    email                 VARCHAR(150) NOT NULL UNIQUE,
    phone                 VARCHAR(20) NULL UNIQUE,
    password_hash         VARCHAR(100) NOT NULL,
    role                  VARCHAR(20) NOT NULL,
    skills                VARCHAR(500) NULL,
    max_open_tasks        INT NULL,
    active                BOOLEAN NOT NULL DEFAULT TRUE,
    must_change_password  BOOLEAN NOT NULL DEFAULT FALSE,

    FOREIGN KEY (organisation_id)
        REFERENCES organisations(id),

    FOREIGN KEY (department_id)
        REFERENCES departments(id)
);

CREATE TABLE complaints (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    organisation_id  BIGINT NOT NULL,
    department_id    BIGINT NULL,
    reporter_id      BIGINT NOT NULL,
    assignee_id      BIGINT NULL,
    title            VARCHAR(200) NOT NULL,
    description      VARCHAR(2000) NOT NULL,
    category         VARCHAR(100) NOT NULL,
    severity         VARCHAR(20) NOT NULL,
    affected_area    VARCHAR(100) NULL,
    ward             VARCHAR(150) NULL,
    address          VARCHAR(300) NULL,
    lat              DOUBLE NULL,
    lng              DOUBLE NULL,
    status           VARCHAR(20) NOT NULL,
    created_at       DATETIME(3) NOT NULL,
    sla_deadline     DATETIME(3) NOT NULL,
    version          BIGINT NOT NULL,

    FOREIGN KEY (organisation_id)
        REFERENCES organisations(id),

    FOREIGN KEY (department_id)
        REFERENCES departments(id),

    FOREIGN KEY (reporter_id)
        REFERENCES users(id),

    FOREIGN KEY (assignee_id)
        REFERENCES users(id)
);

CREATE TABLE complaint_history (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    complaint_id  BIGINT NOT NULL,
    status        VARCHAR(20) NOT NULL,
    actor         VARCHAR(100) NOT NULL,
    note          VARCHAR(600) NOT NULL,
    created_at    DATETIME(3) NOT NULL,

    FOREIGN KEY (complaint_id)
        REFERENCES complaints(id)
);

CREATE TABLE complaint_comments (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    complaint_id  BIGINT NOT NULL,
    author_id     BIGINT NOT NULL,
    body          VARCHAR(1000) NOT NULL,
    created_at    DATETIME(3) NOT NULL,

    FOREIGN KEY (complaint_id)
        REFERENCES complaints(id),

    FOREIGN KEY (author_id)
        REFERENCES users(id)
);

CREATE TABLE audit_logs (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    organisation_id  BIGINT NOT NULL,
    actor            VARCHAR(100) NOT NULL,
    actor_role       VARCHAR(30) NOT NULL,
    action           VARCHAR(50) NOT NULL,
    entity           VARCHAR(50) NOT NULL,
    entity_ref       VARCHAR(200) NOT NULL,
    old_value        VARCHAR(300) NULL,
    new_value        VARCHAR(300) NULL,
    created_at       DATETIME(3) NOT NULL,

    FOREIGN KEY (organisation_id)
        REFERENCES organisations(id)
);
