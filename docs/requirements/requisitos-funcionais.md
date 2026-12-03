# Etapa 02.1 — Requisitos funcionais do nassauTickets

## Objetivo e escopo

Definir o comportamento esperado do sistema de controle de atendimento de um laboratório de análises clínicas, desde a emissão da senha no totem até o encerramento no guichê. O escopo inclui priorização da fila, painel de chamadas com avisos visuais e sonoros, controle de expediente, cadastros, relatórios gerenciais e auditoria.

O [README.md](../../README.md) é a referência para as regras estabelecidas e para a stack do projeto. A API REST usa Node.js 22 LTS com Express, o banco relacional usa MySQL 8.0 e a aplicação web usa React 19 com Vite.

O Agente Cliente (AC) usa o totem de forma anônima. O Agente Atendente (AA) se autentica para operar o atendimento. Um único atendente tem também o perfil de gestor para cadastros e relatórios. O Agente Sistema (AS) aplica as regras de fila, numeração, estado das senhas, expediente e auditoria.

### Classificação dos requisitos

- **Especificação** identifica um comportamento estabelecido no README ou na especificação do professor para a etapa 02, inclusive os comportamentos necessários para cumprir essas regras. Quando o comportamento está definido em termos gerais, os detalhes em aberto têm referência na coluna **Pendências**.
- **Especificação e proposta** identifica um requisito que reúne uma exigência e uma extensão em avaliação, descritas separadamente na linha.
- **Proposta** identifica um comportamento sugerido para completar o desenho funcional. Sua adoção depende de validação. Um travessão na coluna **Pendências** indica que o requisito não remete a uma decisão específica da lista.

As [regras de negócio](regras-de-negocio.md) identificam a origem de cada regra e as propostas pendentes. Os [casos de uso](casos-de-uso.md) vinculam os fluxos aos RFs e aos [requisitos não funcionais](requisitos-nao-funcionais.md). As regras de simulação estão reunidas no MOD-06.

## Identificação dos módulos

| Módulo | Nome | Requisitos |
| --- | --- | --- |
| MOD-01 | Autenticação e autorização | RF-001 a RF-004 |
| MOD-02 | Gestão de atendentes | RF-005 a RF-007 |
| MOD-03 | Gestão de guichês | RF-008 a RF-010, RF-037 |
| MOD-04 | Emissão de senhas | RF-011 a RF-015 |
| MOD-05 | Gerenciamento de filas | RF-016 a RF-019 |
| MOD-06 | Controle de atendimento | RF-020 a RF-025, RF-038, RF-039, RF-045, RF-046 |
| MOD-07 | Painel de chamadas | RF-026 a RF-028 |
| MOD-08 | Controle de expediente | RF-029 a RF-030, RF-040, RF-041 |
| MOD-09 | Relatórios gerenciais | RF-031 a RF-033, RF-042, RF-043 |
| MOD-10 | Auditoria | RF-034 a RF-036, RF-044 |

## Requisitos funcionais

### MOD-01 — Autenticação e autorização

| ID | Classificação | Requisito funcional | Pendências |
| --- | --- | --- | --- |
| RF-001 | Especificação | O sistema deve autenticar o atendente para permitir que ele chame senhas, inicie atendimentos e encerre atendimentos. | PN-01 |
| RF-002 | Especificação | O sistema deve restringir as operações de cadastro e o acesso aos relatórios gerenciais ao atendente com perfil adicional de gestor. | — |
| RF-003 | Especificação | O sistema deve limitar o perfil adicional de gestor a um único atendente. | PN-02 |
| RF-004 | Proposta | O sistema deve permitir que o atendente encerre a sessão local da aba. O JWT emitido continua sujeito à validade e à verificação de conta ativa na API. | PN-01 |

### MOD-02 — Gestão de atendentes

O README atribui ao gestor a responsabilidade pelos cadastros. O cadastro de atendentes e suas operações são detalhados aqui como propostas.

| ID | Classificação | Requisito funcional | Pendências |
| --- | --- | --- | --- |
| RF-005 | Proposta | O sistema deve permitir ao gestor cadastrar atendentes. | PN-02 |
| RF-006 | Proposta | O sistema deve permitir ao gestor consultar e atualizar os dados cadastrais dos atendentes. | PN-02 |
| RF-007 | Proposta | O sistema deve permitir ao gestor desativar e reativar o acesso de atendentes, preservando o histórico vinculado a cada cadastro. | PN-02 |

### MOD-03 — Gestão de guichês

O atendimento em guichês faz parte do escopo. As operações de cadastro e a forma de vincular atendentes a guichês precisam de validação.

| ID | Classificação | Requisito funcional | Pendências |
| --- | --- | --- | --- |
| RF-008 | Proposta | O sistema deve permitir ao gestor cadastrar, consultar e atualizar guichês. | PN-03 |
| RF-009 | Proposta | O sistema deve permitir ao gestor ativar e desativar guichês para operação. | PN-03 |
| RF-010 | Proposta | O sistema deve permitir ao atendente selecionar um guichê disponível antes de operar as chamadas. | PN-03 |
| RF-037 | Especificação | O sistema deve permitir que qualquer guichê em operação atenda todos os tipos de senha. | RN-005 |

### MOD-04 — Emissão de senhas

| ID | Classificação | Requisito funcional | Pendências |
| --- | --- | --- | --- |
| RF-011 | Especificação | O sistema deve permitir que o cliente emita uma senha pelo totem sem autenticação. | — |
| RF-012 | Especificação | O totem deve permitir a emissão de senhas dos tipos `SP` (prioritária), `SE` (retirada de exames) e `SG` (geral). | PN-04. Ver RN-004. |
| RF-013 | Especificação | O sistema deve numerar as senhas no formato `YYMMDD-PPSQ`, com sequência única de três dígitos por tipo, reiniciada diariamente. | PN-05. Ver RN-010 e RN-023. |
| RF-014 | Especificação | O sistema deve incluir cada senha emitida na fila para chamada, considerando seu tipo nas regras de priorização. | — |
| RF-015 | Proposta | O totem deve exibir ao cliente o código da senha emitida após a confirmação da emissão. | PN-06 |

### MOD-05 — Gerenciamento de filas

| ID | Classificação | Requisito funcional | Pendências |
| --- | --- | --- | --- |
| RF-016 | Especificação | Na seleção de senhas para chamada, o sistema deve aplicar a alternância `SP → (SE ou SG) → SP → (SE ou SG)`. | PN-07, PN-08 |
| RF-017 | Especificação | Quando guichês solicitarem a próxima senha simultaneamente, o sistema deve impedir que a mesma senha em espera seja selecionada para mais de um guichê. | — |
| RF-018 | Proposta | O sistema deve exibir ao atendente a quantidade de senhas em espera por tipo. | — |
| RF-019 | Especificação | Quando a fila estiver vazia, o sistema deve tratar a solicitação sem gerar chamada. A interface proposta informa ao atendente que não há senhas aguardando. | PN-08. Ver RN-007 e RN-009. |

A estratégia técnica indicada no README para tratar a concorrência na chamada é o uso de transações do MySQL com bloqueio `FOR UPDATE`. O RF-017 registra o comportamento funcional esperado.

### MOD-06 — Controle de atendimento

| ID | Classificação | Requisito funcional | Pendências |
| --- | --- | --- | --- |
| RF-020 | Especificação | O sistema deve permitir que o atendente chame no guichê a próxima senha selecionada conforme as regras da fila. | PN-03, PN-07, PN-08 |
| RF-021 | Especificação | O sistema deve permitir que o atendente inicie o atendimento da senha chamada. | PN-09 |
| RF-022 | Especificação | O sistema deve permitir que o atendente encerre o atendimento iniciado. | PN-09 |
| RF-023 | Especificação | O sistema deve controlar a evolução da senha por uma máquina de estados e permitir apenas as transições autorizadas. | PN-09 |
| RF-024 | Especificação | O sistema deve permitir que o atendente solicite a segunda e última chamada para uma senha chamada uma vez, quando necessário. | PN-09. Ver RN-012. |
| RF-025 | Especificação | O sistema deve registrar o não comparecimento após duas chamadas sem resposta, conforme o critério de espera a validar. O registro atual é manual e o sistema deixa o intervalo a critério do atendente. A proposta de cancelamento permanece em RF-046. | PN-09. Ver RN-013. |
| RF-038 | Especificação | O sistema deve emitir aviso sonoro de última chamada na segunda chamada. | PN-10. Ver RN-012. |
| RF-039 | Especificação | O sistema deve registrar o atendente e o guichê responsáveis e os horários da primeira chamada, da segunda quando ocorrer, e do início e da finalização do atendimento. | RN-014, RN-029 |
| RF-045 | Especificação | O sistema deve distinguir os parâmetros de simulação de SP, SE, SG e de senhas não atendidas das durações e resultados observados em atendimentos reais. O sorteio da simulação só se aplica a dados simulados. | PN-14. Ver RN-020 a RN-022. |
| RF-046 | Proposta | Se aprovado, o sistema deve permitir o cancelamento administrativo excepcional sob autorização e com registro separado de não comparecimento e descarte de fechamento. | PN-09. Fora do fluxo nominal de RN-011. |

### MOD-07 — Painel de chamadas

| ID | Classificação | Requisito funcional | Pendências |
| --- | --- | --- | --- |
| RF-026 | Especificação | O painel deve anunciar visualmente cada chamada e indicar a senha chamada e o guichê de destino. | PN-10 |
| RF-027 | Especificação | O painel deve emitir um aviso sonoro para cada chamada. | PN-10 |
| RF-028 | Especificação | O painel deve atualizar automaticamente as últimas cinco senhas chamadas, com seus guichês, sem exibir antecipadamente a próxima senha em espera. | PN-10. Ver RN-025. |

### MOD-08 — Controle de expediente

| ID | Classificação | Requisito funcional | Pendências |
| --- | --- | --- | --- |
| RF-029 | Especificação | O sistema deve aplicar o expediente definido das 07h às 17h às operações sujeitas ao horário de funcionamento. | PN-11 |
| RF-030 | Proposta | O totem deve informar ao cliente quando a emissão estiver indisponível por motivo de expediente. | PN-11 |
| RF-040 | Especificação | O sistema deve bloquear primeiras e segundas chamadas fora do expediente e permitir concluir os atendimentos que já estavam iniciados às 17h. | PN-11. Ver RN-016 e RN-018. |
| RF-041 | Especificação | No encerramento do expediente, o sistema deve retirar as senhas restantes da fila de chamadas. | PN-11. Ver RN-015 e RN-019. |

### MOD-09 — Relatórios gerenciais

| ID | Classificação | Requisito funcional | Pendências |
| --- | --- | --- | --- |
| RF-031 | Especificação | O sistema deve disponibilizar ao gestor relatórios gerenciais sobre a operação de atendimento. | PN-12 |
| RF-032 | Proposta | O sistema deve permitir ao gestor filtrar os relatórios por período, tipo de senha e guichê. | PN-12 |
| RF-033 | Especificação e proposta | O sistema deve apresentar os totais de senhas emitidas e atendidas e o tempo médio de atendimento. A versão atual também inclui o tempo médio de espera dos atendimentos concluídos. | PN-12. Ver RN-027 e RN-028. |
| RF-042 | Especificação | O sistema deve oferecer ao gestor relatórios diários e mensais, com quantidades emitidas e atendidas gerais e por tipo e detalhamento por senha. | PN-12. Ver RN-027 e RN-030. |
| RF-043 | Especificação | O sistema deve disponibilizar indicadores de desempenho ao gestor, incluindo o tempo médio de atendimento calculado com os horários efetivos dos atendimentos concluídos. | PN-12. Ver RN-028. |

### MOD-10 — Auditoria

| ID | Classificação | Requisito funcional | Pendências |
| --- | --- | --- | --- |
| RF-034 | Especificação | O sistema deve persistir registros de auditoria referentes às operações abrangidas pelo fluxo de atendimento. | PN-13 |
| RF-035 | Proposta | Em cada evento auditado, o sistema deve registrar o tipo de evento, a data e a hora, a entidade afetada e o responsável quando identificável, preservando o anonimato do cliente no totem. | PN-13 |
| RF-036 | Proposta | O sistema deve permitir ao gestor consultar os registros de auditoria por período e tipo de evento. | PN-13 |
| RF-044 | Especificação | Os registros devem identificar senha, atendente e guichê quando houver atribuição, e distinguir horários de chamada, início e finalização. Os campos de início e finalização devem ficar em branco no detalhamento quando a senha não tiver sido atendida. | PN-13. Ver RN-029 e RN-030. |

## Decisões de negócio pendentes

| ID | Tema | Comportamento atual | Decisão em aberto |
| --- | --- | --- | --- |
| PN-01 | Acesso | Login e senha local com bcrypt. JWT de uma hora e logout local. A senha do gestor pode ser redefinida por script. | Política de sessão por ambiente. |
| PN-02 | Atendentes | Nome, login e senha. O primeiro gestor é criado por script e não pode ser desativado. A desativação de atendentes exige ausência de atendimento ativo. A reativação está disponível pela API. | Transferência do perfil de gestor. |
| PN-03 | Guichês | Seleção na sessão. A primeira chamada reserva o guichê e o atendente até o desfecho. Atendimento ativo impede desativação. O código fica fixo após a primeira atribuição. A reativação está disponível pela API. | — |
| PN-04 | Tipos de senha | O cliente escolhe SP, SE ou SG no totem. | Critérios operacionais de elegibilidade para cada escolha. |
| PN-05 | Numeração | Sequência de 001 a 999 por dia e tipo, em `America/Recife`. O limite retorna HTTP 409. | — |
| PN-06 | Entrega da senha | Exibição do código no totem. | Impressão, caso seja aprovada. |
| PN-07 | Ordem de chamada | No grupo SE/SG, SE tem preferência. A ordem dentro de cada tipo é de emissão, com desempate pela sequência. | Eventual política de espera para SG. |
| PN-08 | Alternância | O turno diário começa em SP. Quando o grupo da vez está vazio, o outro é atendido e a vez do grupo ausente é preservada no banco. | — |
| PN-09 | Ciclo de vida | A rechamada e o não comparecimento são manuais. A ausência só pode ser registrada após a segunda chamada, sem intervalo mínimo imposto pelo sistema. | Intervalo operacional e eventual cancelamento administrativo. |
| PN-10 | Painel | As cinco chamadas mais recentes incluem a rechamada como evento próprio. O navegador anuncia em português brasileiro com áudio ativado. O cursor recupera eventos na reconexão. | — |
| PN-11 | Expediente | Diário, das 07h até antes das 17h em `America/Recife`. Emissão, chamada, rechamada e início exigem expediente aberto. O fechamento retira da fila as senhas sem chamada. As chamadas pendentes podem seguir no próximo expediente. Finalização e registro de ausência continuam permitidos. | — |
| PN-12 | Relatórios | Diário ou mensal, com totais, duração média e tempo médio de espera dos atendimentos concluídos. A interface oferece filtro por dia ou mês. A emissão conta pela emissão e o atendimento pela conclusão. | Filtros adicionais, exportação e outros indicadores. |
| PN-13 | Auditoria | Consulta de auditoria por dia ou mês, com uma linha por senha e os horários da operação. A trilha de eventos também guarda as alterações cadastrais e os descartes. | Consulta por tipo de evento, eventos adicionais e retenção. |

### Decisão adotada para a simulação

**PN-14.** O comando `npm run simular`, executado em `backend/`, processa em memória 100 senhas fictícias por categoria, todas disponíveis no início. Aplica a alternância da fila, sorteia durações contínuas para SP e SG e usa as probabilidades previstas em RN-021 e RN-022. O resumo calcula médias apenas entre senhas atendidas. A simulação roda sem banco de dados e sem esperar o tempo sorteado.
