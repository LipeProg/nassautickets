CREATE TABLE IF NOT EXISTS emissao_idempotente (
    chave CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    senha_id BIGINT UNSIGNED NULL,
    CONSTRAINT uq_emissao_idempotente_senha UNIQUE (senha_id),
    CONSTRAINT fk_emissao_idempotente_senha FOREIGN KEY (senha_id)
        REFERENCES senha (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
