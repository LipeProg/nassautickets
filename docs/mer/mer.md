# Modelo Entidade-Relacionamento do nassauTickets

Modelo lógico para MySQL 8.0 com InnoDB, baseado no [README](../../README.md) e na [documentação de requisitos](../requirements/). No diagrama, **PK** indica chave primária, **FK** indica chave estrangeira e **UK** indica restrição de unicidade. Os atributos são obrigatórios, salvo indicação de nulabilidade.

## Diagrama

```mermaid
erDiagram
    EXPEDIENTE ||--o{ SEQUENCIA_SENHA : "agrupa"
    SEQUENCIA_SENHA ||..o{ SENHA : "numera"
    SENHA ||--o| ATENDIMENTO : "recebe"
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
        varchar(255) senha_hash "Proposta de login local"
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
| Acesso e cadastros | O perfil de gestor é um atributo de `ATENDENTE`. A coluna `marca_gestor` aceita apenas `1` ou `NULL`. A restrição única do MySQL admite vários valores nulos e impede dois gestores simultâneos. Login local com hash é uma hipótese de modelagem (PN-01). O vínculo operacional com o guichê fica no contexto da sessão. A regra de exclusividade do guichê e o procedimento de troca de gestor seguem pendentes (PN-02 e PN-03). Atendentes e guichês referenciados são desativados com preservação dos vínculos históricos. |
| Emissão e unicidade | `SEQUENCIA_SENHA` mantém um contador por data e tipo. `SENHA(data_operacional, tipo)` referencia a chave composta desse contador. Também se aplica `UNIQUE(data_operacional, tipo, sequencia)` em `SENHA`, além da unicidade do código público. Os tipos SP, SE e SG formam um domínio fixo. A reserva da sequência e a emissão ocorrem na mesma transação, com bloqueio do contador por `FOR UPDATE`. A sequência inicial, o tratamento do esgotamento e o fuso da data operacional seguem em PN-05. |
| Fila e concorrência | A fila é consultada em `SENHA` por estado `AGUARDANDO` e ausência de descarte. Um expediente por data guarda o próximo grupo. Na primeira chamada, o bloqueio da linha do expediente serializa a seleção entre guichês. O registro do atendimento, a atualização do estado da senha e a atualização do grupo ocorrem na mesma transação. A PK de `ATENDIMENTO` impede uma segunda atribuição da mesma senha. A escolha entre SE e SG e as regras de avanço do grupo seguem em PN-07 e PN-08. |
| Atendimento e estados | `ATENDIMENTO` nasce com a primeira chamada e pertence a uma única senha, um atendente e um guichê. Assume-se que a mesma atribuição vale para a rechamada e o atendimento. A segunda chamada, o início e o fim ficam nulos até ocorrerem. `SENHA.estado` segue os sete estados de RN-011. As transições são validadas na mesma transação que registra os horários. O não comparecimento exige a segunda chamada e mantém início e fim nulos. |
| Expediente e descarte | O horário de chamadas é de 07h até antes das 17h. `fechamento_processado_em` indica que o descarte da fila foi concluído, inclusive em retomadas após falha. O campo `descartada_em` representa provisoriamente a retirada da fila prevista em RN-015, preservando o estado nominal e o histórico. Atendimentos iniciados podem ser concluídos após as 17h. A emissão fora do horário e o destino das senhas já chamadas seguem em PN-11. O cancelamento administrativo ainda depende de PN-09. |
| Painel e relatórios | As últimas chamadas são obtidas dos dois horários de chamada registrados em `ATENDIMENTO`, com o código da senha e o guichê. A apresentação das rechamadas segue PN-10. Relatórios usam a emissão e os horários registrados, com duração calculada apenas para atendimentos concluídos. As regras de corte por período seguem em PN-12. Painel, relatórios e indicadores são consultas aos dados operacionais. |
| Auditoria e privacidade | `EVENTO_AUDITORIA` guarda o tipo e o horário e referencia o responsável e os alvos quando aplicável. Por exemplo, a emissão anônima referencia a senha, e a alteração cadastral pode referenciar o gestor como ator e outro atendente como alvo. Os eventos abrangidos são gravados junto à operação quando ela for transacional. O modelo mantém o cliente anônimo e usa parâmetros de simulação em ambiente separado dos registros reais. Eventos adicionais e retenção seguem em PN-13 e PNF-05. |

As FKs de registros históricos devem restringir a exclusão direta de registros referenciados. O banco deve limitar a sequência emitida à faixa de 0 a 999, com preenchimento de zeros no código. O fechamento deve verificar o horário e usar o mesmo bloqueio do expediente que a primeira chamada, gravando o descarte e a conclusão do processamento na mesma transação. Os horários de eventos são armazenados em UTC, e a data operacional é calculada no fuso a validar. A seleção final de índices para a fila, as consultas por período e a auditoria depende dos planos de execução e do volume esperado (RNF-011).
