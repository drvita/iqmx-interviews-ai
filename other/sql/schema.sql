-- =============================================================
-- Interview Platform — Database Schema
-- PostgreSQL 15
-- =============================================================

-- -------------------------------------------------------------
-- ROLES
-- -------------------------------------------------------------
CREATE TABLE roles (
    id          SERIAL          PRIMARY KEY,
    name        VARCHAR(50)     NOT NULL UNIQUE,
    description TEXT,
    created_at  TIMESTAMPTZ     NOT NULL
);

-- -------------------------------------------------------------
-- PARTNERS
-- -------------------------------------------------------------
CREATE TABLE partners (
    id          SERIAL          PRIMARY KEY,
    name        VARCHAR(255)    NOT NULL UNIQUE,
    is_active   BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ     NOT NULL,
    updated_at  TIMESTAMPTZ     NOT NULL
);

-- -------------------------------------------------------------
-- USERS
-- password_hash nullable: preparado para auth futura
-- -------------------------------------------------------------
CREATE TABLE users (
    id              SERIAL          PRIMARY KEY,
    role_id         INTEGER         NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    partner_id      INTEGER         REFERENCES partners(id) ON DELETE SET NULL,
    full_name       VARCHAR(255)    NOT NULL,
    email           VARCHAR(255)    NOT NULL UNIQUE,
    password_hash   VARCHAR(255),
    is_active       BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ     NOT NULL,
    updated_at      TIMESTAMPTZ     NOT NULL
);

CREATE INDEX idx_users_role_id ON users(role_id);
CREATE INDEX idx_users_partner_id ON users(partner_id);
CREATE INDEX idx_users_email   ON users(email);

-- -------------------------------------------------------------
-- JOB PROFILES
-- system_prompt: instrucciones al LLM para cada vacante
-- -------------------------------------------------------------
CREATE TABLE job_profiles (
    id                SERIAL          PRIMARY KEY,
    created_by        INTEGER         REFERENCES users(id) ON DELETE SET NULL,
    partner_id        INTEGER         REFERENCES partners(id) ON DELETE SET NULL,
    title             VARCHAR(255)    NOT NULL,
    description       TEXT,
    short_description VARCHAR(255),
    max_messages      INTEGER,
    system_prompt     TEXT            NOT NULL,
    is_active         BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ     NOT NULL,
    updated_at        TIMESTAMPTZ     NOT NULL
);

CREATE INDEX idx_job_profiles_created_by ON job_profiles(created_by);
CREATE INDEX idx_job_profiles_partner_id ON job_profiles(partner_id);

-- -------------------------------------------------------------
-- INTERVIEWS
-- uuid: identificador público para la URL /user/interview/[UUID]
-- id:   clave interna usada en relaciones y queries
-- -------------------------------------------------------------
CREATE TABLE interviews (
    id              SERIAL          PRIMARY KEY,
    uuid            UUID            NOT NULL UNIQUE,
    candidate_id    INTEGER         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    job_profile_id  INTEGER         NOT NULL REFERENCES job_profiles(id) ON DELETE RESTRICT,
    candidate_cv_id INTEGER         REFERENCES candidate_cvs(id) ON DELETE SET NULL,
    created_by      INTEGER         REFERENCES users(id) ON DELETE SET NULL,
    status          VARCHAR(20)     NOT NULL DEFAULT 'pending',
    scheduled_at    TIMESTAMPTZ,
    started_at      TIMESTAMPTZ,
    completed_at    TIMESTAMPTZ,
    score           DECIMAL(5,2),
    summary         TEXT,
    created_at      TIMESTAMPTZ     NOT NULL,
    updated_at      TIMESTAMPTZ     NOT NULL,

    CONSTRAINT chk_interview_status CHECK (status IN ('pending', 'active', 'completed', 'expired'))
);

CREATE UNIQUE INDEX idx_interviews_uuid          ON interviews(uuid);
CREATE        INDEX idx_interviews_candidate_id  ON interviews(candidate_id);
CREATE        INDEX idx_interviews_job_profile   ON interviews(job_profile_id);
CREATE        INDEX idx_interviews_candidate_cv  ON interviews(candidate_cv_id);
CREATE        INDEX idx_interviews_status        ON interviews(status);

-- -------------------------------------------------------------
-- INTERVIEW MESSAGES
-- role: 'human' = candidato, 'ai' = LLM
-- metadata: campos extra del LLM (end, tokens, etc.) en JSON
-- -------------------------------------------------------------
CREATE TABLE interview_messages (
    id              SERIAL          PRIMARY KEY,
    interview_id    INTEGER         NOT NULL REFERENCES interviews(id) ON DELETE CASCADE,
    role            VARCHAR(10)     NOT NULL,
    content         TEXT            NOT NULL,
    metadata        JSONB,
    audio_url       VARCHAR(512),
    latency_ms      INTEGER,
    created_at      TIMESTAMPTZ     NOT NULL,

    CONSTRAINT chk_message_role CHECK (role IN ('human', 'ai'))
);

CREATE INDEX idx_interview_messages_interview_id ON interview_messages(interview_id);
CREATE INDEX idx_interview_messages_created_at   ON interview_messages(interview_id, created_at);

-- -------------------------------------------------------------
-- PROFILES
-- config: configuraciones personalizadas del perfil en JSONB
-- -------------------------------------------------------------
CREATE TABLE profiles (
    id                 SERIAL          PRIMARY KEY,
    user_id            INTEGER         NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    birth_date         DATE,
    preferred_language VARCHAR(50)    NOT NULL DEFAULT 'es',
    gender             VARCHAR(50),
    config             JSONB,
    created_at         TIMESTAMPTZ     NOT NULL,
    updated_at         TIMESTAMPTZ     NOT NULL
);

CREATE INDEX idx_profiles_user_id ON profiles(user_id);

-- -------------------------------------------------------------
-- SESSIONS
-- -------------------------------------------------------------
CREATE TABLE sessions (
    id          SERIAL          PRIMARY KEY,
    user_id     INTEGER         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    ip_address  VARCHAR(45),
    user_agent  TEXT,
    token       VARCHAR(512),
    is_active   BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ     NOT NULL,
    expires_at  TIMESTAMPTZ
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_token   ON sessions(token);

-- -------------------------------------------------------------
-- CANDIDATE CVS
-- -------------------------------------------------------------
CREATE TABLE candidate_cvs (
    id           SERIAL          PRIMARY KEY,
    candidate_id INTEGER         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title        VARCHAR(255)    NOT NULL,
    summary      TEXT,
    file_path    VARCHAR(512)    NOT NULL,
    created_at   TIMESTAMPTZ     NOT NULL,
    updated_at   TIMESTAMPTZ     NOT NULL
);

CREATE INDEX idx_candidate_cvs_candidate_id ON candidate_cvs(candidate_id);
