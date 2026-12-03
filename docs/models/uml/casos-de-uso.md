# Diagrama de casos de uso do nassauTickets

Os identificadores correspondem aos [casos de uso documentados](../../requirements/casos-de-uso.md). O diagrama usa um fluxograma Mermaid para representar os atores, a fronteira do sistema e os casos de uso.

```mermaid
flowchart LR
    AC["«ator» Cliente (AC)"]
    AA["«ator» Atendente (AA)"]
    G["«perfil adicional» Gestor"]
    G -.->|especializa| AA

    subgraph NT["Sistema nassauTickets"]
        UC001(["UC-001 · Emitir senha"])
        UC002(["UC-002 · Realizar login"])
        UC003(["UC-003 · Encerrar sessão"])
        UC004(["UC-004 · Selecionar guichê"])
        UC005(["UC-005 · Chamar próxima senha"])
        UC006(["UC-006 · Chamar novamente"])
        UC007(["UC-007 · Iniciar atendimento"])
        UC008(["UC-008 · Finalizar atendimento"])
        UC009(["UC-009 · Registrar não comparecimento"])
        UC010(["UC-010 · Consultar painel de chamadas"])
        UC011(["UC-011 · Gerenciar atendentes"])
        UC012(["UC-012 · Gerenciar guichês"])
        UC013(["UC-013 · Encerrar expediente"])
        UC014(["UC-014 · Consultar relatório diário"])
        UC015(["UC-015 · Consultar relatório mensal"])
        UC016(["UC-016 · Consultar auditoria"])
        UC017(["UC-017 · Consultar indicadores de desempenho"])
        AS["Agente Sistema (AS)"]
        AS --- UC013
    end

    AC --- UC001
    AC --- UC007
    AC --- UC010
    AA --- UC002
    AA --- UC003
    AA --- UC004
    AA --- UC005
    AA --- UC006
    AA --- UC007
    AA --- UC008
    AA --- UC009
    AA --- UC013
    G --- UC011
    G --- UC012
    G --- UC014
    G --- UC015
    G --- UC016
    G --- UC017
```

O AS aplica as regras dentro da fronteira do sistema e conduz o encerramento do expediente. Em UC-009, o atendente registra a ausência manualmente após duas chamadas. Em UC-016, o gestor consulta a auditoria por dia ou mês. [Requisitos funcionais](../../requirements/requisitos-funcionais.md)
