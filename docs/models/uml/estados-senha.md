# Diagrama de estados da senha

O diagrama representa os sete estados de RN-011 e o descarte previsto para o fechamento da fila. [Regras de negócio](../../requirements/regras-de-negocio.md)

```mermaid
stateDiagram-v2
    state "NÃO_COMPARECEU" as NAO_COMPARECEU

    [*] --> EMITIDA: Emitir código único
    EMITIDA --> AGUARDANDO: Incluir na fila
    AGUARDANDO --> CHAMADA: Primeira chamada [expediente aberto e senha elegível]
    CHAMADA --> CHAMADA_NOVAMENTE: Segunda chamada [expediente aberto e rechamada necessária]
    CHAMADA --> EM_ATENDIMENTO: Iniciar [comparecimento e expediente aberto]
    CHAMADA_NOVAMENTE --> EM_ATENDIMENTO: Iniciar [comparecimento e expediente aberto]
    CHAMADA_NOVAMENTE --> NAO_COMPARECEU: Registrar ausência [duas chamadas sem resposta e registro manual]
    EM_ATENDIMENTO --> ATENDIDA: Finalizar o atendimento iniciado
    ATENDIDA --> [*]
    NAO_COMPARECEU --> [*]
    AGUARDANDO --> [*]: Descartar no fechamento da fila

    note right of AGUARDANDO
        O descarte grava descartada_em
        e retira a senha da fila.
    end note
```

Chamadas e rechamadas são permitidas das 07h até antes das 17h. A finalização de um atendimento iniciado pode ocorrer após o fechamento. No descarte, o pseudestado final indica o fim do fluxo, enquanto a implementação preserva `SENHA.estado` e preencher `descartada_em`. A ausência é registrada manualmente após duas chamadas. Senhas já chamadas seguem atribuídas e podem ser retomadas no próximo expediente. [MER](../../mer/mer.md) · [Requisitos funcionais](../../requirements/requisitos-funcionais.md)
