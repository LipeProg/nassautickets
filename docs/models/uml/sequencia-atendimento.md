# Diagrama de sequência da chamada e do atendimento

O fluxo começa com o atendente autenticado, um guichê associado e a fila consultável. As etapas correspondem aos casos UC-005 a UC-010. [Casos de uso](../../requirements/casos-de-uso.md)

```mermaid
sequenceDiagram
    actor AA as Atendente
    participant AS as Sistema
    participant BD as MySQL
    participant P as Painel
    actor AC as Cliente

    AA->>AS: Solicitar próxima senha para o guichê
    AS->>AS: Validar acesso, guichê e expediente
    alt Solicitação inválida ou fora do expediente
        AS-->>AA: Informar recusa
    else Solicitação válida
        AS->>BD: Bloquear EXPEDIENTE com FOR UPDATE e consultar SENHA elegível
        Note over AS,BD: Aplicar a alternância SP e SE ou SG conforme a política da fila
        alt Fila sem senha elegível
            AS->>BD: Encerrar a transação sem alterações
            AS-->>AA: Informar que não há senha para chamar
        else Senha selecionada
            AS->>BD: Criar ATENDIMENTO com atendente, guichê e horário
            AS->>BD: Atualizar SENHA para CHAMADA e o próximo grupo de EXPEDIENTE
            alt Falha de gravação
                AS->>BD: Reverter a transação
                AS-->>AA: Informar falha na chamada
            else Transação confirmada
                BD-->>AS: Confirmar primeira chamada
                AS-->>AA: Confirmar código chamado
                P->>AS: Consultar chamadas por polling
                AS-->>P: Retornar chamadas confirmadas
                P-->>AC: Mostrar senha e guichê com aviso sonoro

                opt Cliente ausente e critérios de rechamada atendidos
                    AA->>AS: Solicitar segunda chamada
                    AS->>BD: Validar vínculo, estado e expediente e gravar segunda chamada
                    BD-->>AS: Confirmar estado CHAMADA_NOVAMENTE
                    P->>AS: Consultar eventos após o cursor
                    AS-->>P: Retornar a segunda chamada confirmada
                    P-->>AC: Mostrar senha e guichê com aviso sonoro de última chamada
                end

                alt Cliente comparece e o início é permitido
                    AC->>AA: Apresentar-se no guichê
                    AA->>AS: Iniciar atendimento
                    AS->>BD: Validar vínculo, estado e expediente e gravar início e EM_ATENDIMENTO
                    BD-->>AS: Confirmar início
                    AS-->>AA: Confirmar início
                    AA->>AS: Finalizar atendimento já iniciado
                    AS->>BD: Validar estado e gravar fim e ATENDIDA
                    BD-->>AS: Confirmar finalização
                    AS-->>AA: Confirmar conclusão
                else Duas chamadas sem resposta
                    AA->>AS: Registrar não comparecimento
                    AS->>BD: Validar transição e registrar NÃO_COMPARECEU
                    BD-->>AS: Confirmar registro de ausência
                    AS-->>AA: Confirmar não comparecimento
                end
            end
        end
    end
```

A primeira chamada grava o atendimento, o estado e o próximo grupo em uma única transação. A rechamada mantém a atribuição da primeira chamada. Os eventos auditáveis são persistidos em `EVENTO_AUDITORIA` junto à operação transacional, quando aplicável. O painel apresenta as últimas cinco senhas chamadas e recebe apenas chamadas confirmadas. O início exige expediente aberto. A finalização e o não comparecimento podem ser registrados após o fechamento. Se a resposta de um encerramento se perder, o terminal consulta a senha pelo identificador antes de liberar nova tentativa. [MER](../../mer/mer.md) · [Regras de negócio](../../requirements/regras-de-negocio.md)
