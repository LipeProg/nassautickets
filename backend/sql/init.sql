-- O MySQL do Compose seleciona o banco indicado por MYSQL_DATABASE.
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS atendente (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(120) NOT NULL,
    login VARCHAR(120) NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    marca_gestor TINYINT NULL,
    CONSTRAINT uq_atendente_login UNIQUE (login),
    CONSTRAINT uq_atendente_gestor UNIQUE (marca_gestor),
    CONSTRAINT ck_atendente_gestor CHECK (marca_gestor = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS guiche (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(20) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_guiche_codigo UNIQUE (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS expediente (
    data_operacional DATE PRIMARY KEY,
    proximo_grupo VARCHAR(12) COLLATE utf8mb4_bin NULL,
    fechamento_processado_em DATETIME(6) NULL,
    CONSTRAINT ck_expediente_proximo_grupo CHECK (proximo_grupo IN ('SP', 'SE_SG'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sequencia_senha (
    data_operacional DATE NOT NULL,
    tipo CHAR(2) COLLATE utf8mb4_bin NOT NULL,
    ultima_sequencia SMALLINT UNSIGNED NOT NULL,
    PRIMARY KEY (data_operacional, tipo),
    CONSTRAINT ck_sequencia_senha_tipo CHECK (tipo IN ('SP', 'SE', 'SG')),
    CONSTRAINT ck_sequencia_senha_limite CHECK (ultima_sequencia <= 999),
    CONSTRAINT fk_sequencia_senha_expediente FOREIGN KEY (data_operacional)
        REFERENCES expediente (data_operacional) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS senha (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    data_operacional DATE NOT NULL,
    tipo CHAR(2) COLLATE utf8mb4_bin NOT NULL,
    sequencia SMALLINT UNSIGNED NOT NULL,
    codigo CHAR(12) COLLATE utf8mb4_bin NOT NULL,
    emitida_em DATETIME(6) NOT NULL,
    estado VARCHAR(20) COLLATE utf8mb4_bin NOT NULL,
    descartada_em DATETIME(6) NULL,
    CONSTRAINT uq_senha_codigo UNIQUE (codigo),
    CONSTRAINT uq_senha_sequencia UNIQUE (data_operacional, tipo, sequencia),
    CONSTRAINT ck_senha_sequencia_limite CHECK (sequencia <= 999),
    CONSTRAINT ck_senha_estado CHECK (estado IN (
        'EMITIDA', 'AGUARDANDO', 'CHAMADA', 'CHAMADA_NOVAMENTE',
        'EM_ATENDIMENTO', 'ATENDIDA', 'NÃO_COMPARECEU'
    )),
    CONSTRAINT fk_senha_sequencia FOREIGN KEY (data_operacional, tipo)
        REFERENCES sequencia_senha (data_operacional, tipo) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS atendimento (
    senha_id BIGINT UNSIGNED PRIMARY KEY,
    atendente_id BIGINT UNSIGNED NOT NULL,
    guiche_id BIGINT UNSIGNED NOT NULL,
    primeira_chamada_em DATETIME(6) NOT NULL,
    segunda_chamada_em DATETIME(6) NULL,
    inicio_em DATETIME(6) NULL,
    fim_em DATETIME(6) NULL,
    CONSTRAINT fk_atendimento_senha FOREIGN KEY (senha_id)
        REFERENCES senha (id) ON DELETE RESTRICT,
    CONSTRAINT fk_atendimento_atendente FOREIGN KEY (atendente_id)
        REFERENCES atendente (id) ON DELETE RESTRICT,
    CONSTRAINT fk_atendimento_guiche FOREIGN KEY (guiche_id)
        REFERENCES guiche (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS evento_auditoria (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tipo VARCHAR(40) NOT NULL,
    ocorrido_em DATETIME(6) NOT NULL,
    atendente_ator_id BIGINT UNSIGNED NULL,
    atendente_alvo_id BIGINT UNSIGNED NULL,
    senha_id BIGINT UNSIGNED NULL,
    guiche_id BIGINT UNSIGNED NULL,
    CONSTRAINT fk_evento_auditoria_ator FOREIGN KEY (atendente_ator_id)
        REFERENCES atendente (id) ON DELETE RESTRICT,
    CONSTRAINT fk_evento_auditoria_alvo FOREIGN KEY (atendente_alvo_id)
        REFERENCES atendente (id) ON DELETE RESTRICT,
    CONSTRAINT fk_evento_auditoria_senha FOREIGN KEY (senha_id)
        REFERENCES senha (id) ON DELETE RESTRICT,
    CONSTRAINT fk_evento_auditoria_guiche FOREIGN KEY (guiche_id)
        REFERENCES guiche (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
