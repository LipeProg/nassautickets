# nassauTickets

Sistema acadêmico de controle de atendimento para um laboratório de análises clínicas. O cliente emite uma senha anônima no totem e acompanha as chamadas no painel. Atendentes operam a fila nos guichês, e o gestor mantém os cadastros e consulta relatórios e auditoria.


## Membros

| Luis Felipe Ferreira de Oliveira | 01806955| Scrum Master |

## Objetivo

Aplicar engenharia de requisitos, modelagem relacional e desenvolvimento web ao controle de filas, desde a emissão até a conclusão do atendimento.

## Tecnologias utilizadas

- **Banco de dados** — MySQL 8.0 em Docker Compose. O InnoDB oferece chaves e transações com bloqueio de linhas para preservar a numeração e a atribuição das senhas.
- **Backend** — Node.js 22, Express 5 e o driver `mysql2`. A API REST centraliza as regras e usa JWT para autenticação e bcrypt para armazenar hashes de senhas.
- **Frontend** — React 19, Vite 8, React Router e CSS. Os componentes compartilham a navegação e a sessão, e o painel consulta a API periodicamente.

JavaScript e JSON são usados no frontend e no backend. O navegador acessa o MySQL por meio da API.

## Arquitetura e estrutura

As rotas e os controladores recebem as requisições. Os serviços aplicam as regras de negócio e usam repositórios para consultar ou gravar dados no MySQL. O perfil adicional de gestor é restrito a um único atendente.

```text
nassauTickets/
├── backend/
│   ├── src/          # Configuração, rotas, controladores, serviços e repositórios
│   ├── scripts/      # Criação e recuperação do gestor, simulação
│   └── sql/          # Esquema inicial e migração de idempotência
├── docs/             # Requisitos, MER, diagramas e mockups
├── frontend/
│   └── src/          # Páginas, componentes, hooks, serviços e estilos
├── docker-compose.yml
├── .gitignore
├── LICENSE
└── README.md
```

Consulte os [requisitos](docs/requirements/), o [MER](docs/mer/mer.md), os [diagramas UML](docs/models/uml/) e os [mockups](docs/mockups/).

## Instalação e execução local

### 1. Pré-requisitos e clone

Use Git, Node.js **22.12 ou posterior da linha 22.x** com npm, Docker com Compose v2 que ofereça a opção `--wait` e um navegador. Use OpenSSL para gerar o segredo do JWT.

```bash
git clone -b dev https://github.com/LipeProg/nassautickets.git
cd nassautickets
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
openssl rand -hex 32
```

### 2. Variáveis de ambiente

No `backend/.env`, substitua os valores de exemplo de `DB_PASSWORD` e `DB_ROOT_PASSWORD` por senhas locais. Cole a saída do OpenSSL em `JWT_SECRET`. Mantenha o segredo e as senhas nos arquivos locais.

| Arquivo | Valores locais |
| --- | --- |
| `backend/.env` | `PORT=3000`, `CORS_ORIGIN=http://localhost:5173`, `DB_HOST=127.0.0.1`, `DB_PORT=3307`, `DB_NAME=nassautickets` e `DB_USER=nassautickets` |
| `frontend/.env` | `VITE_API_URL=http://localhost:3000` |

Se mudar a porta da API, atualize também `VITE_API_URL`. Se usar outra origem para o frontend, ajuste `CORS_ORIGIN`.

### 3. MySQL e dependências

Execute os comandos na raiz do projeto. O Compose usa o arquivo `backend/.env` e aplica os scripts SQL em ordem na primeira inicialização de um volume novo.

```bash
docker compose --env-file backend/.env up -d --wait mysql
npm --prefix backend ci
npm --prefix frontend ci
```

Se já usava um volume criado antes da migração de idempotência, siga o procedimento de [atualização do banco](#atualizar-um-banco-já-inicializado).

### 4. Primeiro gestor

Com o MySQL disponível, preencha `GESTOR_NOME`, `GESTOR_LOGIN` e `GESTOR_SENHA` no `backend/.env`. A senha deve ter pelo menos oito caracteres e no máximo 72 bytes.

```bash
npm --prefix backend run criar-gestor
```

Após o cadastro, remova os valores `GESTOR_*` do arquivo local. Use as credenciais cadastradas em `/login`. No primeiro acesso, cadastre um guichê em **Guichês** e selecione-o no terminal antes de chamar uma senha.

### 5. Backend e frontend

Na raiz, execute um comando por terminal.

```bash
npm --prefix backend run dev
npm --prefix frontend run dev
```

`npm --prefix backend start` inicia a API sem reinicialização automática por alterações de código.

| Interface | Endereço | Acesso |
| --- | --- | --- |
| Totem | <http://localhost:5173/> | Público |
| Painel | <http://localhost:5173/painel> | Público |
| Login | <http://localhost:5173/login> | Público |
| Terminal | <http://localhost:5173/atendimento> | Atendente autenticado |
| Gestão de atendentes | <http://localhost:5173/gestao/atendentes> | Gestor |
| Gestão de guichês | <http://localhost:5173/gestao/guiches> | Gestor |
| Relatórios e auditoria | <http://localhost:5173/gestao/relatorios> | Gestor |
| Status da API e do banco | <http://localhost:3000/health> | Público |

## Emissão e fila

Para testar o fluxo fora das 07h às 17h, configure `IGNORAR_EXPEDIENTE=true` no `backend/.env` e reinicie a API. Durante o teste, o encerramento automático da fila fica pausado. Emita uma senha nova se a fila já tiver sido descartada. Ao terminar, volte para `false` e reinicie a API. Em `NODE_ENV=production`, a jornada padrão é obrigatória.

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
- Rechamar e iniciar exigem o guichê ativo da atribuição e expediente aberto. Uma senha já chamada que continuar pendente às 17h pode ser retomada no próximo expediente. A finalização de atendimento iniciado e o registro de não comparecimento ficam disponíveis fora do expediente (PN-11). Atendimento ativo impede a desativação do atendente ou do guichê.

## Simulação

Na raiz do projeto, execute `npm --prefix backend run simular`. O script usa 100 senhas fictícias por categoria, todas em fila desde o início, e aplica a mesma alternância da operação. Cada senha tem 5% de chance de ausência. O resumo mostra os totais e a média de duração dos atendimentos realizados por categoria.

| Categoria | Duração simulada |
| --- | --- |
| SP | Distribuição uniforme entre 10 e 20 minutos |
| SE | 1 minuto em 95% dos casos e 5 minutos nos demais |
| SG | Distribuição uniforme entre 2 e 8 minutos |

A simulação roda em memória e dispensa a API e o MySQL.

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

- O logout remove a sessão da aba. Um JWT já emitido pode ser aceito pela API até sua expiração, uma hora após o login, enquanto a conta estiver ativa.
- A deduplicação de emissões depende da reutilização da mesma chave de idempotência. Uma repetição sem a chave original pode emitir outra senha.
- O áudio do painel depende do suporte do navegador e da ativação pelo usuário. A recuperação de chamadas usa o cursor da página aberta.
- Os relatórios da interface têm seleção por dia ou mês. Filtros por tipo, guichê ou evento e exportação permanecem em avaliação.

## Atualizar um banco já inicializado

O Docker Compose aplica a migração de emissão no primeiro uso de um volume novo. Para atualizar um volume existente, execute na raiz do projeto:

```bash
docker compose --env-file backend/.env exec -T mysql sh -c \
  'export MYSQL_PWD="$MYSQL_PASSWORD"; exec mysql --user="$MYSQL_USER" --database="$MYSQL_DATABASE"' \
  < backend/sql/002-emissao-idempotente.sql
```

## Estratégia de branches

- `dev` reúne as alterações de desenvolvimento e é a branch de referência para executar a implementação atual.
- `main` é reservada para versões estáveis. A versão de entrega pode ser incorporada após a revisão do conteúdo em `dev`.

## Membros

| Nome | Matrícula | Papel |
| --- | --- | --- |
| Luis Felipe Ferreira de Oliveira | A confirmar | A confirmar |

O nome consta na [licença MIT](LICENSE). A matrícula, o papel acadêmico e a composição completa da equipe precisam de confirmação.
