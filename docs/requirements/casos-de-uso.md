# Etapa 02.4 — Casos de uso do nassauTickets

Os fluxos referenciam os [requisitos funcionais](requisitos-funcionais.md), os [requisitos não funcionais](requisitos-nao-funcionais.md) e as [regras de negócio](regras-de-negocio.md). AC é o Cliente, AA é o Atendente e AS é o Sistema. O gestor é um AA com perfil adicional. Um fluxo marcado como proposta depende da validação dos requisitos ou das decisões referenciadas.

## UC-001 — Emitir senha

- **Objetivo.** Colocar o cliente na fila com uma senha única do tipo necessário.
- **Atores.** AC e AS.
- **Pré-condições.** Totem disponível e emissão permitida pela política de expediente que for aprovada.
- **Fluxo principal.** 1. O AC seleciona SP, SE ou SG. 2. O AS valida o tipo, gera o código com a sequência diária correspondente e persiste a emissão. 3. A senha passa de `EMITIDA` a `AGUARDANDO` ao entrar na fila. 4. O totem entrega o código pelo meio aprovado.
- **Fluxos alternativos.** Se o AC mudar o tipo antes de confirmar, o totem usa a escolha final. Fora do expediente, uma nova emissão é bloqueada e o totem informa o horário. Uma consulta idempotente pode recuperar uma senha já emitida.
- **Fluxos de exceção.** Tipo inválido impede a emissão. Se falhar a gravação, o totem não confirma a senha. Se o resultado for incerto, o totem repete a consulta usando a chave original para recuperar a emissão, conforme RNF-019.
- **Pós-condições.** Uma emissão confirmada corresponde a uma senha única e elegível para chamada conforme as regras da fila.
- **Requisitos relacionados.** RF-011 a RF-015, RF-030, RNF-005, RNF-014, RNF-018, RNF-019, RNF-026.
- **Regras de negócio relacionadas.** RN-001, RN-004, RN-010, RN-011, RN-017, RN-023, RN-024.

## UC-002 — Realizar login

- **Objetivo.** Autenticar o atendente e aplicar seu perfil de acesso.
- **Atores.** AA e AS.
- **Pré-condições.** O AA possui acesso habilitado e o serviço de autenticação está disponível.
- **Fluxo principal.** 1. O AA informa as credenciais previstas. 2. O AS as valida. 3. O AS inicia a sessão e disponibiliza as funções autorizadas.
- **Fluxos alternativos.** Se o AA for gestor, o AS também disponibiliza as funções de cadastro e relatórios.
- **Fluxos de exceção.** Credenciais inválidas ou acesso desativado impedem o início da sessão. O acesso usa login e senha local. A recuperação do gestor usa o script de redefinição, conforme PN-01.
- **Pós-condições.** O AA fica autenticado com o perfil aplicável.
- **Requisitos relacionados.** RF-001 a RF-003, RNF-001 a RNF-004, RNF-008.
- **Regras de negócio relacionadas.** RN-002, RN-003.

## UC-003 — Encerrar sessão

- **Objetivo.** Encerrar o acesso autenticado ao terminal.
- **Atores.** AA e AS.
- **Pré-condições.** Sessão do AA iniciada. Fluxo proposto conforme RF-004.
- **Fluxo principal.** 1. O AA solicita a saída. 2. O terminal remove a sessão e o token da aba. 3. O acesso às rotas privadas volta a exigir login.
- **Fluxos alternativos.** Se a sessão já expirou, o terminal direciona o AA à tela de acesso.
- **Fluxos de exceção.** O encerramento é local e funciona durante uma falha de comunicação.
- **Pós-condições.** A aba perde acesso às rotas privadas. A API pode aceitar um JWT já emitido até expirar, desde que a conta esteja ativa. Um atendimento em aberto permanece atribuído.
- **Requisitos relacionados.** RF-004, RNF-003, RNF-019.
- **Regras de negócio relacionadas.** RN-002.

## UC-004 — Selecionar guichê

- **Objetivo.** Vincular o terminal do atendente a um guichê para operar chamadas.
- **Atores.** AA e AS.
- **Pré-condições.** AA autenticado e guichê ativo disponível para seleção.
- **Fluxo principal.** 1. O AS lista os guichês disponíveis. 2. O AA seleciona um guichê. 3. O AS valida e registra a associação.
- **Fluxos alternativos.** Se não houver guichê disponível, o AS informa a situação e permite nova consulta.
- **Fluxos de exceção.** Se o guichê ficar indisponível entre a consulta e a confirmação, o AS recusa o vínculo e atualiza a lista.
- **Pós-condições.** O guichê vinculado pode atender SP, SE e SG.
- **Requisitos relacionados.** RF-010, RF-037, RNF-003, RNF-015.
- **Regras de negócio relacionadas.** RN-002, RN-005.

## UC-005 — Chamar próxima senha

- **Objetivo.** Atribuir ao guichê a primeira chamada da próxima senha elegível.
- **Atores.** AA e AS.
- **Pré-condições.** AA autenticado com guichê associado, solicitação dentro do expediente e fila consultável.
- **Fluxo principal.** 1. O AA solicita a próxima senha. 2. O AS determina a senha elegível conforme a alternância e a política de seleção aprovada. 3. O AS registra o atendente, o guichê e o horário, muda a senha para `CHAMADA` e atualiza a alternância de forma consistente. 4. Após a confirmação, o painel anuncia a chamada.
- **Fluxos alternativos.** Se a fila estiver vazia, nenhuma chamada é criada. Se faltar só o grupo da vez, o outro grupo é chamado e a vez do grupo ausente é preservada, conforme RN-009. A indicação de quantidades em espera por tipo no terminal é proposta em RF-018.
- **Fluxos de exceção.** Fora do expediente, a solicitação é recusada. Em disputa concorrente, o AS deve preservar a ordem e evitar atribuição duplicada. O painel só divulga chamadas confirmadas.
- **Pós-condições.** A senha chamada tem um responsável e fica indisponível para outra primeira chamada.
- **Requisitos relacionados.** RF-016, RF-017, RF-019, RF-020, RF-026, RF-027, RF-037, RF-039, RF-040, RNF-012, RNF-013, RNF-018.
- **Regras de negócio relacionadas.** RN-005 a RN-009, RN-011, RN-012, RN-016, RN-023 a RN-025, RN-029.

## UC-006 — Chamar novamente

- **Objetivo.** Realizar a segunda e última chamada, quando necessária.
- **Atores.** AA e AS.
- **Pré-condições.** AA autenticado, senha vinculada ao atendimento do guichê em `CHAMADA`, expediente aberto e critério de espera atendido conforme PN-09.
- **Fluxo principal.** 1. O AA solicita a rechamada. 2. O AS valida o estado e o expediente, grava o horário e muda o estado para `CHAMADA_NOVAMENTE`. 3. O painel atualiza a apresentação e emite o aviso sonoro de última chamada.
- **Fluxos alternativos.** Se o cliente comparecer antes da rechamada, o AA inicia o atendimento em UC-007. A política de atualização do histórico após rechamada segue PN-10.
- **Fluxos de exceção.** Após as 17h ou se já houve rechamada, o AS rejeita a solicitação. Se a transação falhar, não publica outro aviso.
- **Pós-condições.** A segunda chamada fica registrada. A rechamada não consome outro turno de seleção da fila.
- **Requisitos relacionados.** RF-023, RF-024, RF-026 a RF-028, RF-038 a RF-040, RNF-016, RNF-018, RNF-030.
- **Regras de negócio relacionadas.** RN-011 a RN-013, RN-016, RN-025, RN-029.

## UC-007 — Iniciar atendimento

- **Objetivo.** Registrar o início do atendimento quando o cliente comparecer.
- **Atores.** AA, AC e AS.
- **Pré-condições.** AA autenticado, cliente presente e senha em `CHAMADA` ou `CHAMADA_NOVAMENTE`.
- **Fluxo principal.** 1. O AA confirma o comparecimento. 2. O AS valida a senha e o vínculo com o atendimento do guichê. 3. O AS registra a hora de início e muda para `EM_ATENDIMENTO`.
- **Fluxos alternativos.** O mesmo fluxo vale após a primeira ou a segunda chamada. Uma senha já chamada às 17h mantém o vínculo e pode ter o atendimento iniciado no próximo expediente.
- **Fluxos de exceção.** Estado incompatível, vínculo inválido ou transição concorrente impede novo registro de início.
- **Pós-condições.** A senha fica em atendimento e tem horário de início e responsáveis rastreáveis.
- **Requisitos relacionados.** RF-021, RF-023, RF-039, RNF-016, RNF-018.
- **Regras de negócio relacionadas.** RN-011, RN-012, RN-014, RN-019, RN-029.

## UC-008 — Finalizar atendimento

- **Objetivo.** Registrar a conclusão de um atendimento iniciado.
- **Atores.** AA e AS.
- **Pré-condições.** AA autenticado e senha em `EM_ATENDIMENTO` sob responsabilidade registrada.
- **Fluxo principal.** 1. O AA confirma a conclusão. 2. O AS valida o estado, registra o horário de finalização e muda a senha para `ATENDIDA`. 3. Os horários passam a compor o detalhamento e os indicadores.
- **Fluxos alternativos.** Se o expediente tiver encerrado, o AA conclui normalmente o atendimento já iniciado.
- **Fluxos de exceção.** Senhas em estados diferentes de `EM_ATENDIMENTO` não recebem outro encerramento. Falha de persistência impede a confirmação. Se a resposta for perdida, o AA consulta a situação da senha. O terminal só permite repetir a ação após essa consulta e se a senha ainda estiver em `EM_ATENDIMENTO`.
- **Pós-condições.** A senha fica atendida e a duração real pode ser calculada.
- **Requisitos relacionados.** RF-022, RF-023, RF-039, RF-040, RF-043, RNF-016, RNF-018, RNF-019.
- **Regras de negócio relacionadas.** RN-011, RN-014, RN-018, RN-022, RN-028, RN-029.

## UC-009 — Registrar não comparecimento

- **Objetivo.** Encerrar a senha que não teve resposta após duas chamadas.
- **Atores.** AA e AS. O registro é manual.
- **Pré-condições.** Senha em `CHAMADA_NOVAMENTE` e cliente ausente.
- **Fluxo principal.** 1. O AA solicita o registro de não comparecimento. 2. O AS confirma as duas chamadas e a ausência de início do atendimento. 3. O AS registra `NÃO_COMPARECEU` e preserva o histórico.
- **Fluxos alternativos.** Se o cliente comparecer antes do registro de ausência, o fluxo pode seguir UC-007.
- **Fluxos de exceção.** Após uma única chamada ou com atendimento já iniciado, o AS rejeita a transição. Se a resposta for perdida, o AA consulta a situação da senha. O terminal só permite repetir a ação após essa consulta e se a senha ainda estiver em `CHAMADA_NOVAMENTE`.
- **Pós-condições.** A senha está encerrada por não comparecimento, com os campos de início e finalização em branco.
- **Requisitos relacionados.** RF-023 a RF-025, RF-044, RNF-016, RNF-019, RNF-022.
- **Regras de negócio relacionadas.** RN-011, RN-013, RN-022, RN-029, RN-030.

## UC-010 — Consultar painel de chamadas

- **Objetivo.** Permitir ao cliente identificar a senha chamada e o guichê correspondente.
- **Atores.** AC e AS.
- **Pré-condições.** Painel conectado ao sistema.
- **Fluxo principal.** 1. O painel apresenta as últimas cinco senhas chamadas com seus guichês. 2. Ao receber uma chamada confirmada, atualiza a lista automaticamente e emite aviso visual e sonoro. 3. Na segunda chamada, emite o aviso de última chamada.
- **Fluxos alternativos.** Com menos de cinco senhas chamadas, o painel apresenta somente as disponíveis. A primeira chamada e a rechamada ocupam posições próprias no painel. O som requer ativação no navegador.
- **Fluxos de exceção.** Se a fonte de chamadas ficar indisponível, o painel sinaliza a interrupção e mantém a última lista recebida. Ao reconectar, recupera os eventos após o último cursor confirmado e usa os identificadores para evitar avisos sonoros duplicados.
- **Pós-condições.** O cliente vê apenas chamadas já realizadas. Senhas em espera nunca são antecipadas.
- **Requisitos relacionados.** RF-026 a RF-028, RF-038, RNF-010, RNF-019, RNF-028, RNF-030, RNF-032.
- **Regras de negócio relacionadas.** RN-012, RN-025.

## UC-011 — Gerenciar atendentes

- **Objetivo.** Manter os cadastros dos atendentes e seu acesso.
- **Atores.** Gestor e AS.
- **Pré-condições.** Gestor autenticado. Operações específicas de manutenção seguem RF-005 a RF-007 e PN-02.
- **Fluxo principal.** 1. O gestor consulta os atendentes. 2. Seleciona cadastro, edição ou desativação. 3. O AS valida as permissões e os dados e grava a alteração.
- **Fluxos alternativos.** O gestor pode consultar sem alterar ou reativar um atendente pela API. A transferência do perfil de gestor permanece em avaliação.
- **Fluxos de exceção.** A API rejeita acesso sem perfil de gestor, dados inválidos, tentativa de desativar o gestor e desativação de um atendente com atendimento ativo.
- **Pós-condições.** O cadastro reflete a alteração válida e preserva seus vínculos históricos.
- **Requisitos relacionados.** RF-002, RF-003, RF-005 a RF-007, RNF-002, RNF-003, RNF-005, RNF-027.
- **Regras de negócio relacionadas.** RN-003.

## UC-012 — Gerenciar guichês

- **Objetivo.** Manter identificação e disponibilidade operacional dos guichês.
- **Atores.** Gestor e AS.
- **Pré-condições.** Gestor autenticado. Operações específicas de manutenção seguem RF-008, RF-009 e PN-03.
- **Fluxo principal.** 1. O gestor consulta os guichês. 2. Seleciona cadastro, edição ou desativação. 3. O AS valida os dados e grava a alteração.
- **Fluxos alternativos.** O gestor pode consultar sem alterar ou reativar um guichê pela API.
- **Fluxos de exceção.** A API rejeita acesso sem perfil de gestor e dados inválidos. Atendimento ativo bloqueia a desativação. Uma chamada registrada impede a mudança do código do guichê.
- **Pós-condições.** O cadastro é atualizado e os vínculos de atendimentos anteriores permanecem rastreáveis.
- **Requisitos relacionados.** RF-002, RF-008, RF-009, RF-037, RNF-002, RNF-003, RNF-015.
- **Regras de negócio relacionadas.** RN-003, RN-005.

## UC-013 — Encerrar expediente

- **Objetivo.** Encerrar novas chamadas às 17h, retirar as senhas da fila e preservar atendimentos iniciados.
- **Atores.** AS e AA.
- **Pré-condições.** O relógio de operação atinge as 17h, no horário de Recife. O sistema verifica o fechamento ao iniciar e a cada minuto.
- **Fluxo principal.** 1. O AS bloqueia primeiras e segundas chamadas. 2. Registra `descartada_em` e o evento de auditoria para as senhas que ainda estão na fila. 3. O AA continua podendo concluir os atendimentos já iniciados.
- **Fluxos alternativos.** Com fila vazia, encerra-se o expediente sem descarte. Novas emissões e inícios ficam bloqueados. Senhas já chamadas seguem atribuídas e podem ser retomadas no próximo expediente.
- **Fluxos de exceção.** Se houver falha no descarte, o sistema tenta novamente na próxima verificação. O bloqueio pelo horário continua valendo.
- **Pós-condições.** As senhas descartadas ficam inelegíveis para chamada e os atendimentos em curso podem ser finalizados.
- **Requisitos relacionados.** RF-029, RF-030, RF-040, RF-041, RNF-016 a RNF-019, RNF-022.
- **Regras de negócio relacionadas.** RN-015 a RN-019, RN-022.

## UC-014 — Consultar relatório diário

- **Objetivo.** Consultar totais, detalhamento e desempenho do dia selecionado.
- **Atores.** Gestor e AS.
- **Pré-condições.** Gestor autenticado e data válida.
- **Fluxo principal.** 1. O gestor escolhe a data. 2. O AS aplica o critério diário aprovado. 3. Apresenta totais de emitidas e atendidas, gerais e por tipo, médias de atendimento e espera quando calculáveis e detalhamento por senha.
- **Fluxos alternativos.** Na ausência de registros, propõe-se exibir contagens zeradas e indicar média indisponível. Filtros adicionais seguem PN-12.
- **Fluxos de exceção.** Data inválida é rejeitada. Falha na leitura é informada sem apresentar acumulados incompletos como resultado final.
- **Pós-condições.** O relatório fica disponível para consulta e os dados de origem permanecem preservados. Os campos de início e finalização ficam em branco para senhas não atendidas.
- **Requisitos relacionados.** RF-031 a RF-033, RF-042 a RF-044, RNF-002, RNF-009.
- **Regras de negócio relacionadas.** RN-003, RN-027 a RN-030.

## UC-015 — Consultar relatório mensal

- **Objetivo.** Consultar os resultados consolidados do mês selecionado.
- **Atores.** Gestor e AS.
- **Pré-condições.** Gestor autenticado e mês e ano válidos.
- **Fluxo principal.** 1. O gestor escolhe mês e ano. 2. O AS aplica o critério mensal aprovado. 3. Apresenta totais gerais e por tipo, tempo médio de atendimento quando calculável e detalhamento das senhas do período.
- **Fluxos alternativos.** Em mês sem registros, os totais são zero e as médias ficam indisponíveis. Uma senha pode contar em meses diferentes pela emissão e pela conclusão.
- **Fluxos de exceção.** Período inválido ou erro na consulta impede a entrega do resultado.
- **Pós-condições.** O gestor pode consultar o consolidado e rastrear as senhas de origem.
- **Requisitos relacionados.** RF-031 a RF-033, RF-042 a RF-044, RNF-002, RNF-009, RNF-011.
- **Regras de negócio relacionadas.** RN-003, RN-027 a RN-030.

## UC-016 — Consultar auditoria

- **Objetivo.** Verificar o histórico registrado de operações e responsáveis.
- **Atores.** Gestor e AS. O perfil e o escopo de leitura são propostos em RF-036.
- **Pré-condições.** Sessão autenticada com permissão de leitura de auditoria conforme PN-13.
- **Fluxo principal.** 1. O gestor informa o dia ou mês. 2. O AS valida a autorização e consulta os registros persistidos. 3. Exibe uma linha por senha com atendente, guichê e horários disponíveis.
- **Fluxos alternativos.** Se não houver registros compatíveis, o AS apresenta a lista vazia. Os filtros finais seguem PN-13.
- **Fluxos de exceção.** Uma consulta sem autorização é negada. Falha no armazenamento é informada como erro de consulta.
- **Pós-condições.** Os registros são consultados sem alteração.
- **Requisitos relacionados.** RF-034 a RF-036, RF-039, RF-044, RNF-022, RNF-024, RNF-025, RNF-029.
- **Regras de negócio relacionadas.** RN-029, RN-030.

## UC-017 — Consultar indicadores de desempenho

- **Objetivo.** Acompanhar o desempenho do atendimento com dados reais do período.
- **Atores.** Gestor e AS.
- **Pré-condições.** Gestor autenticado e período válido.
- **Fluxo principal.** 1. O gestor seleciona o período. 2. O AS calcula o tempo médio com a duração dos atendimentos concluídos. 3. Exibe a média e os demais indicadores que forem aprovados.
- **Fluxos alternativos.** Sem atendimentos concluídos, informa-se que a média está indisponível. O relatório já inclui a média de espera entre emissão e início dos atendimentos concluídos. Outros indicadores seguem PN-12.
- **Fluxos de exceção.** Erro de leitura ou dados insuficientes para um indicador são sinalizados no resultado.
- **Pós-condições.** O gestor pode avaliar os indicadores calculáveis com base nos registros efetivos do atendimento.
- **Requisitos relacionados.** RF-031, RF-033, RF-043, RF-045, RNF-002, RNF-009.
- **Regras de negócio relacionadas.** RN-003, RN-020 a RN-022, RN-028.
