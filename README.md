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
```

## Emissão e fila

- `POST /senhas` recebe `{"tipo":"SP"}` (ou `SE`, `SG`) sem login. A senha é criada em `EMITIDA` e passa a `AGUARDANDO` na mesma transação MySQL. A API só confirma a emissão depois que a senha entra na fila. A numeração começa em `001` para cada tipo a cada dia. Ao alcançar `999`, novas emissões desse tipo retornam HTTP 409 até o próximo expediente.
- O Totem envia um UUID no cabeçalho `Idempotency-Key` e conserva a chave na sessão da aba até confirmar a emissão. Repetir a requisição com a mesma chave e tipo devolve a senha original, inclusive fora do expediente. Reusar a chave com outro tipo retorna HTTP 409. Clientes que omitem o cabeçalho continuam criando uma nova senha a cada requisição.
- `POST /fila/chamar` exige o token de um atendente com guichê selecionado. Retorna a primeira chamada ou HTTP 204 se não houver senha disponível. O turno inicial do dia é SP. No turno SE/SG, SE tem preferência. Dentro de cada tipo vale a ordem de emissão, com desempate pela sequência. Se o grupo da vez estiver vazio, chama-se o outro grupo e mantém-se a vez do grupo que faltou. Fila vazia preserva o turno.
- A emissão e a primeira chamada funcionam diariamente das 07h até antes das 17h em `America/Recife`. Os horários de emissão e chamada são armazenados em UTC. As senhas em espera tornam-se inelegíveis às 17h. A API registra o descarte no banco na próxima verificação, feita ao iniciar e a cada minuto, inclusive para dias anteriores. O fechamento preserva as senhas que já foram chamadas.

## Atendimento

- `GET /atendimentos/atual` consulta o atendimento ativo do atendente autenticado. Retorna HTTP 204 quando não houver atendimento.
- `GET /atendimentos/:senhaId` retorna os dados e o estado confirmado de um atendimento do próprio atendente, inclusive `ATENDIDA` e `NÃO_COMPARECEU`. Retorna HTTP 404 se a senha não estiver atribuída ao solicitante.
- `POST /atendimentos/:senhaId/rechamar`, `/iniciar`, `/finalizar` e `/nao-comparecimento` operam sobre a senha atribuída ao atendente. Uma transição incompatível com o estado atual retorna HTTP 409.
- Se a resposta de uma finalização ou de um registro de não comparecimento se perder, o terminal guarda a pendência na sessão da aba. Use **Consultar situação da senha** para confirmar o resultado. Uma nova tentativa fica disponível somente após a consulta e se o estado ainda permitir a ação.
- A primeira chamada reserva o atendente e o guichê até a finalização ou o registro de não comparecimento. A rechamada é a segunda e última tentativa. A ausência é confirmada manualmente pelo atendente após duas chamadas, sem tempo mínimo imposto pelo sistema (PN-09).
- Rechamar e iniciar exigem o guichê ativo da atribuição e expediente aberto. Uma senha já chamada que continuar pendente às 17h pode ser retomada no próximo expediente. A finalização de atendimento iniciado e o registro de não comparecimento ficam disponíveis fora do expediente, mesmo se o guichê tiver sido desativado (PN-11).

## Simulação

Na raiz do projeto, execute `npm --prefix backend run simular`. O script usa 100 senhas fictícias por categoria, todas em fila desde o início, e processa as chamadas com a mesma alternância da aplicação. Os tempos são sorteados em minutos simulados e a probabilidade de ausência é de 5% para cada senha. O resumo mostra quantidades e médias por categoria. A simulação roda em memória e dispensa MySQL e a API.

## Painel de chamadas

`GET /painel/chamadas` é público. O campo `chamadas` contém até cinco eventos para exibição, do mais recente ao mais antigo. A primeira chamada e a rechamada ocupam posições próprias. Cada chamada tem `eventoId` (código da senha e tentativa), `codigo`, `tipo`, `guiche` (código), `chamadaEm` (UTC) e `tentativa` (`1` ou `2`).

A primeira consulta retorna um `cursor` inicial (string) e `eventos` vazio. A cada dois segundos, o painel envia o último cursor recebido em `GET /painel/chamadas?depoisDe=<cursor>`. A resposta inclui até 100 novos eventos confirmados em ordem de registro e o cursor para o próximo lote. Se a conexão cair, o painel retoma a partir do mesmo cursor enquanto a página permanecer aberta. Com o áudio ativado, o painel anuncia cada `eventoId` uma vez e sinaliza a tentativa `2` como última chamada.

## Relatórios gerenciais e auditoria

Os endpoints exigem `Authorization: Bearer <token>` de um gestor ativo. O período é obrigatório.

| Endpoint | Consulta |
| --- | --- |
| `GET /relatorios/diario?data=2026-12-02` | Emissões e atendimentos concluídos no dia indicado. |
| `GET /relatorios/mensal?mes=2026-12` | Emissões e atendimentos concluídos no mês indicado. |
| `GET /relatorios/auditoria?data=2026-12-02` ou `?mes=2026-12` | Emissões, chamadas, inícios e finalizações registrados no período, com uma linha por senha. |

- O objeto `periodo` contém `inicio`, `fimExclusivo` e `fuso`. Os limites são dias civis em `America/Recife`. Os horários dos registros são devolvidos em UTC.
- Os relatórios diário e mensal retornam `periodo`, `totais` (`emitidas` e `atendidas`), `porTipo` (SP, SE e SG com os mesmos totais e `tempoMedioAtendimentoSegundos`), `indicadores` e `senhas`. O detalhamento inclui `codigo`, `tipo`, `emitidaEm`, `inicioEm`, `fimEm` e `guiche`.
- A emissão conta no período de `emitidaEm`, e o atendimento conta no período de `fimEm`. A lista de senhas inclui todas as que foram emitidas ou concluídas no período, uma vez por relatório. Os indicadores calculam `tempoMedioAtendimentoSegundos` (do início à finalização) e `tempoMedioEsperaSegundos` (da emissão ao início) sobre os atendimentos concluídos no período. Sem conclusões, as médias são `null`.
- A auditoria retorna `periodo` e `registros`. Cada registro contém `senha` (código), `atendente` (`id` e `nome`), `guiche`, `primeiraChamadaEm`, `segundaChamadaEm`, `inicioEm` e `fimEm`. As chamadas registradas e o guichê atribuído continuam visíveis mesmo se a senha não for atendida. Campos sem informação, inclusive início e finalização para senhas sem atendimento concluído, retornam `null`.

## Limitações conhecidas

- O logout remove a sessão do navegador. Um JWT já emitido permanece válido até o vencimento.

## Atualizar um banco já inicializado

O Docker Compose aplica a migração de emissão no primeiro uso de um volume novo. Para atualizar um volume existente, execute na raiz do projeto:

```bash
docker compose --env-file backend/.env exec -T mysql sh -c \
  'export MYSQL_PWD="$MYSQL_PASSWORD"; exec mysql --user="$MYSQL_USER" --database="$MYSQL_DATABASE"' \
  < backend/sql/002-emissao-idempotente.sql
```
