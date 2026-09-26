CREATE TABLE IF NOT EXISTS embedding_jobs (
    id VARCHAR(36) PRIMARY KEY,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    cover_audio_filename VARCHAR(255) NOT NULL,
    secret_type VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL,
    cover_duration_seconds DOUBLE,
    sample_rate INT,
    error_message TEXT NULL
);

CREATE TABLE IF NOT EXISTS embedding_results (
    id VARCHAR(36) PRIMARY KEY,
    job_id VARCHAR(36) NOT NULL,
    method VARCHAR(32) NOT NULL,
    psnr DOUBLE,
    snr DOUBLE,
    mse DOUBLE,
    ber DOUBLE,
    capacity_bits_per_sec DOUBLE,
    steganalysis_score DOUBLE,
    stego_file_path VARCHAR(512),
    CONSTRAINT fk_results_job FOREIGN KEY (job_id) REFERENCES embedding_jobs (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS frame_actions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    job_id VARCHAR(36) NOT NULL,
    frame_index INT NOT NULL,
    feature_vector_json LONGTEXT NOT NULL,
    chosen_strength INT NOT NULL,
    chosen_band VARCHAR(32) NOT NULL,
    q_value DOUBLE NOT NULL,
    CONSTRAINT fk_actions_job FOREIGN KEY (job_id) REFERENCES embedding_jobs (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS attack_results (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    embedding_result_id VARCHAR(36) NOT NULL,
    attack_type VARCHAR(64) NOT NULL,
    ber_after_attack DOUBLE NOT NULL,
    CONSTRAINT fk_attack_result FOREIGN KEY (embedding_result_id) REFERENCES embedding_results (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS qtable_snapshots (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    qtable_json LONGTEXT NOT NULL
);

CREATE INDEX idx_embedding_results_job ON embedding_results(job_id);
CREATE INDEX idx_frame_actions_job ON frame_actions(job_id);
CREATE INDEX idx_attack_results_res ON attack_results(embedding_result_id);
