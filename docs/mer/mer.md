# Modelo Entidade-Relacionamento do nassauTickets

Modelo lógico para MySQL 8.0 com InnoDB, baseado no [README](../../README.md) e na [documentação de requisitos](../requirements/). No diagrama, **PK** indica chave primária, **FK** indica chave estrangeira e **UK** indica restrição de unicidade. Os atributos são obrigatórios, salvo indicação de nulabilidade.

## Diagrama

```mermaid
erDiagram
    EXPEDIENTE ||--o{ SEQUENCIA_SENHA : "agrupa"
    SEQUENCIA_SENHA ||..o{ SENHA : "numera"
    SENHA ||--o| ATENDIMENTO : "recebe"
    SENHA |o..o| EMISSAO_IDEMPOTENTE : "vincula"
    ATENDENTE ||..o{ ATENDIMENTO : "responde por"
    GUICHE ||..o{ ATENDIMENTO : "recebe"
    SENHA |o..o{ EVENTO_AUDITORIA : "e afetada por"
    ATENDENTE |o..o{ EVENTO_AUDITORIA : "executa"
    ATENDENTE |o..o{ EVENTO_AUDITORIA : "e afetado por"
    GUICHE |o..o{ EVENTO_AUDITORIA : "e referenciado em"

    ATENDENTE {
        bigint id PK
        varchar(120) nome
        varchar(120) login UK
        varchar(255) senha_hash "Hash bcrypt"
        boolean ativo
        tinyint marca_gestor UK "1 para gestor ou NULL"
    }

    GUICHE {
        bigint id PK
        varchar(20) codigo UK
        boolean ativo
    }

    EXPEDIENTE {
        date data_operacional PK
        varchar(12) proximo_grupo "SP ou SE_SG, pode ser NULL antes da inicializacao"
        datetime(6) fechamento_processado_em "Pode ser NULL"
    }

    SEQUENCIA_SENHA {
        date data_operacional PK, FK
        char(2) tipo PK "SP, SE ou SG"
        smallint ultima_sequencia
    }

    SENHA {
        bigint id PK
        date data_operacional FK "Parte da FK composta"
        char(2) tipo FK "Parte da FK composta"
        smallint sequencia "Tres digitos na exibicao"
        char(12) codigo UK "YYMMDD-PPSQ"
        datetime(6) emitida_em
        varchar(20) estado
        datetime(6) descartada_em "Pode ser NULL"
    }

    ATENDIMENTO {
        bigint senha_id PK, FK
        bigint atendente_id FK
        bigint guiche_id FK
        datetime(6) primeira_chamada_em
        datetime(6) segunda_chamada_em "Pode ser NULL"
        datetime(6) inicio_em "Pode ser NULL"
        datetime(6) fim_em "Pode ser NULL"
    }

    EMISSAO_IDEMPOTENTE {
        char(36) chave PK "UUID em ASCII com comparacao binaria"
        bigint senha_id FK, UK "Pode ser NULL durante a reserva"
    }

    EVENTO_AUDITORIA {
        bigint id PK
        varchar(40) tipo
        datetime(6) ocorrido_em
        bigint atendente_ator_id FK "Pode ser NULL"
        bigint atendente_alvo_id FK "Pode ser NULL"
        bigint senha_id FK "Pode ser NULL"
        bigint guiche_id FK "Pode ser NULL"
    }
```

## Decisões de modelagem

| Área | Decisão |
| --- | --- |
| Acesso e cadastros | `marca_gestor` aceita `1` ou `NULL`. A restrição única permite vários atendentes e apenas um gestor. O login verifica o hash bcrypt. O guichê selecionado fica na sessão JWT. A primeira chamada reserva o atendente e o guichê até o desfecho. A desativação preserva os vínculos e é bloqueada durante atendimento ativo. O código do guichê permanece fixo após a primeira atribuição. |
| Emissão e unicidade | `SEQUENCIA_SENHA` mantém um contador por data operacional e tipo. `SENHA(data_operacional, tipo)` referencia essa chave composta. `SENHA` tem unicidade por data, tipo e sequência, além da unicidade do código público. A emissão bloqueia o contador e grava a transição de `EMITIDA` para `AGUARDANDO` na mesma transação. |
| Idempotência | `EMISSAO_IDEMPOTENTE` reserva a chave UUID informada pelo cliente. Na mesma transação, vincula a senha emitida ou devolve a senha existente se o tipo coincidir. A FK é opcional durante a reserva e `UNIQUE(senha_id)` permite no máximo uma chave vinculada a cada senha. Emissões sem chave continuam válidas. O esquema está na [migração 002](../../backend/sql/002-emissao-idempotente.sql). |
| Fila e concorrência | A fila consulta senhas em `AGUARDANDO` sem descarte. O bloqueio de `EXPEDIENTE` serializa a seleção entre guichês e protege a alternância. A transação registra o atendimento, atualiza a senha e avança o próximo grupo. A PK de `ATENDIMENTO` impede uma segunda atribuição da mesma senha. |
| Atendimento e estados | `ATENDIMENTO` nasce na primeira chamada e identifica a senha, o atendente e o guichê. A rechamada e o atendimento usam essa atribuição. Os horários de rechamada, início e fim ficam nulos até a operação correspondente. O registro de ausência exige a segunda chamada e mantém início e fim nulos. |
| Expediente e descarte | O expediente diário vai das 07h até antes das 17h em `America/Recife`. O descarte preenche `descartada_em` nas senhas ainda em fila e `fechamento_processado_em` registra a conclusão desse processamento. As senhas já chamadas permanecem atribuídas. |
| Painel e relatórios | O painel exibe as cinco chamadas mais recentes pelos horários de `ATENDIMENTO`, com posições próprias para a primeira e a segunda chamada. O cursor de recuperação usa os IDs das chamadas em `EVENTO_AUDITORIA`. Relatórios usam o período da emissão ou conclusão conforme o indicador. A auditoria por senha usa as operações registradas no intervalo. |
| Auditoria e privacidade | `EVENTO_AUDITORIA` guarda tipo, horário e referências ao responsável e aos alvos quando aplicável. A emissão anônima referencia a senha. Os eventos abrangidos são gravados na mesma transação da operação. A simulação usa dados fictícios em memória. |

As FKs históricas restringem a exclusão dos registros referenciados. A sequência emitida vai de 001 a 999. Os horários dos eventos ficam em UTC e a data operacional é calculada em `America/Recife`.
