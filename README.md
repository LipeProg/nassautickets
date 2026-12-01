# nassauTickets

Sistema de Controle de Atendimento para um Laboratório de Análises Clínicas, responsável pelo gerenciamento completo de emissão, priorização de fila, chamada sonora/visual, atendimento nos guichês, auditoria e relatórios gerenciais.

## Objetivo

Consolidar práticas de engenharia de software, organização de repositórios Git/GitHub, documentação técnica, banco de dados relacional, APIs REST e desenvolvimento frontend com React, atendendo integralmente às regras de negócio e requisitos operacionais do laboratório.

## Tecnologias Utilizadas

* **Banco de Dados:** MySQL 8.0
* **Backend:** Node.js LTS 22 com Express
* **Frontend:** React 19 (Vite)

### Justificativa Técnica
A stack **Node.js + Express + React + MySQL 8.0** foi escolhida pela uniformidade de linguagem (JavaScript/JSON de ponta a ponta), facilidade de integração via API REST, suporte nativo do MySQL 8.0 a transações com bloqueio (`FOR UPDATE`) para controle de concorrência na chamada de senhas, e reatividade do React para atualização dinâmica do totem, painel de chamadas e terminal do atendente.

## Arquitetura e Visão Geral do Sistema

O sistema opera com três agentes principais:
* **AC (Agente Cliente):** interage anonimamente via Totem para emitir senhas (`SP`, `SE`, `SG`).
* **AA (Agente Atendente):** autentica-se no sistema para chamar senhas, iniciar e encerrar atendimentos. Um único atendente possui perfil adicional de **Gestor** para cadastros e relatórios.
* **AS (Agente Sistema):** orquestra a regra de priorização `[SP] -> [SE|SG] -> [SP] -> [SE|SG]`, numeração `YYMMDD-PPSQ`, máquina de estados das senhas, expediente (07h às 17h) e persistência de auditoria.

### Estrutura do Repositório
```text
nassauTickets/
├── backend/          # API REST em Node.js + Express e scripts SQL
├── docs/             # Documentação (requisitos, MER, UML, mockups e branding)
├── frontend/         # Aplicação Web em React (Totem, Painel e Atendimento)
├── .gitignore
├── LICENSE
└── README.md
