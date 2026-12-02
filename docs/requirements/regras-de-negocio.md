# Etapa 02.3 — Regras de negócio do nassauTickets

As **exigências do professor** vêm da especificação da etapa 02. O [README](../../README.md) registra a **decisão técnica estabelecida** sobre a stack e indica a estratégia de bloqueio, tratada aqui como **proposta de implementação**. As regras com decisão pendente têm referência às pendências da [etapa 02.1](requisitos-funcionais.md). Os vínculos apontam também para os [RNFs](requisitos-nao-funcionais.md) e [casos de uso](casos-de-uso.md).

## Agentes, permissões e tipos de senha

| ID | Classificação | Regra | Referências |
| --- | --- | --- | --- |
| RN-001 | Exigência do professor | O Agente Cliente (AC) emite senha anonimamente no totem. | RF-011, RNF-026, UC-001 |
| RN-002 | Exigência do professor | O Agente Atendente (AA) deve se autenticar para operar chamadas e atendimentos. O Agente Sistema (AS) aplica as regras e registra o resultado das operações. | RF-001, RNF-001, UC-002, UC-005 a UC-009 |
| RN-003 | Exigência do professor | Apenas um atendente pode possuir o perfil adicional de gestor. O gestor é responsável pelos cadastros e relatórios. | RF-002, RF-003, RNF-002, UC-011, UC-012, UC-014, UC-015, UC-017 |
| RN-004 | Exigência do professor | SP é senha prioritária, SE é senha para retirada de exames e SG é senha geral. | RF-012, UC-001 |
| RN-005 | Exigência do professor | Qualquer guichê em operação pode atender os três tipos de senha. | RF-037, UC-004, UC-005 |

## Priorização e numeração

| ID | Classificação | Regra | Referências |
| --- | --- | --- | --- |
| RN-006 | Exigência do professor | A fila alterna SP → (SE ou SG) → SP → (SE ou SG). SP tem maior prioridade, SE tem prioridade operacional especial e SG tem menor prioridade. | RF-016, RNF-012, UC-005 |
| RN-007 | Exigência do professor | O sistema deve lidar com a ausência de senhas elegíveis. Uma fila totalmente vazia não gera chamada. | RF-019, UC-005 |
| RN-008 | Decisão de negócio pendente, com proposta | No turno SE ou SG, propõe-se escolher a SE mais antiga quando houver SE e usar a SG mais antiga na falta de SE. Dentro de cada tipo, propõe-se ordem de emissão e desempate pela sequência. Isso dá efeito à prioridade especial de SE, mas pode prolongar a espera de SG sob demanda contínua de SE. Validar se será necessária uma proteção contra espera prolongada. | PN-07, RF-016, UC-005 |
| RN-009 | Decisão de negócio pendente, com proposta | Se o grupo da vez estiver vazio, propõe-se atender o outro grupo e manter como próximo o grupo que ficou sem chamada. Assim o grupo ausente volta a ter oportunidade assim que receber senha. Se ambos estiverem vazios, propõe-se manter o turno corrente. Validar a inicialização em SP na abertura de cada expediente e o comportamento de retomada após indisponibilidade. | PN-08, RF-016, RF-019, UC-005 |
| RN-010 | Exigência do professor | A senha segue `YYMMDD-PPSQ`. YY, MM e DD são ano, mês e dia da emissão com dois dígitos cada. PP é o código do tipo. SQ é uma sequência de três dígitos, independente por tipo e reiniciada a cada dia. O código emitido deve ser único. | RF-013, RNF-014, PN-05, UC-001 |

## Máquina de estados e atendimento

| ID | Classificação | Regra | Referências |
| --- | --- | --- | --- |
| RN-011 | Exigência do professor | Os estados da senha são `EMITIDA`, `AGUARDANDO`, `CHAMADA`, `CHAMADA_NOVAMENTE`, `EM_ATENDIMENTO`, `ATENDIDA` e `NÃO_COMPARECEU`. O quadro abaixo define o fluxo derivado desses estados. | RF-014, RF-023, RNF-016, UC-001, UC-005 a UC-009 |
| RN-012 | Exigência do professor | A primeira chamada ocorre quando a senha é selecionada para um guichê. Se o cliente comparecer, o atendimento pode começar imediatamente. Se for necessária uma segunda chamada, ela é a última e deve ter aviso sonoro de última chamada. | RF-020, RF-021, RF-024, RF-038, UC-005 a UC-007 |
| RN-013 | Exigência do professor | O não comparecimento só pode ser registrado após duas chamadas e ausência de resposta à última. A especificação não fixa o intervalo de espera nem o gatilho de registro. | RF-025, PN-09, UC-006, UC-009 |
| RN-014 | Exigência do professor | O atendimento começa após o comparecimento e só pode ser finalizado se tiver sido iniciado. Devem ser registrados o atendente e o guichê responsáveis. | RF-021, RF-022, RF-039, UC-007, UC-008 |
| RN-015 | Decisão de negócio pendente, com proposta | Para o descarte ao fim do expediente, propõe-se registrar um motivo de encerramento separado do estado nominal, com horário da retirada, preservando o histórico e tornando a senha inelegível. Validar essa representação ou a adoção de um estado próprio. O descarte de fila não equivale a não comparecimento. | RF-041, PN-11, UC-013 |

### Transições válidas do fluxo nominal

| Origem | Destino | Evento e condição |
| --- | --- | --- |
| Criação | `EMITIDA` | A emissão gera um código único para o tipo escolhido. |
| `EMITIDA` | `AGUARDANDO` | O sistema inclui a senha na fila. A separação em estados descreve o ciclo funcional. |
| `AGUARDANDO` | `CHAMADA` | Primeira chamada da senha selecionada para um guichê, dentro do expediente. |
| `CHAMADA` | `CHAMADA_NOVAMENTE` | Segunda e última chamada, quando necessária e dentro do expediente. |
| `CHAMADA` | `EM_ATENDIMENTO` | Cliente comparece na primeira chamada. |
| `CHAMADA_NOVAMENTE` | `EM_ATENDIMENTO` | Cliente comparece após a segunda chamada. |
| `CHAMADA_NOVAMENTE` | `NÃO_COMPARECEU` | Ausência de resposta após a última chamada, conforme critério a validar em PN-09. |
| `EM_ATENDIMENTO` | `ATENDIDA` | Atendente encerra o atendimento iniciado, inclusive após as 17h. |

### Transições inválidas

Fora das transições do quadro, a máquina nominal rejeita mudanças de estado. Em particular, é inválido iniciar atendimento sem chamada, finalizar antes de iniciar, marcar não comparecimento após apenas uma chamada, fazer uma terceira chamada, retornar senha chamada à fila ou reabrir `ATENDIDA` e `NÃO_COMPARECEU`. Para o descarte ao encerrar a fila, aplica-se RN-019 e a representação de RN-015 fica sujeita à validação.

## Expediente

| ID | Classificação | Regra | Referências |
| --- | --- | --- | --- |
| RN-016 | Exigência do professor | O expediente começa às 07h e encerra às 17h. As chamadas e rechamadas só podem ocorrer a partir das 07h e antes das 17h. | RF-029, RF-040, PN-11, UC-005, UC-006, UC-013 |
| RN-017 | Decisão de negócio pendente, com proposta | Validar se a emissão também será proibida fora do expediente. Propõe-se bloqueá-la nesse intervalo e informar o horário de funcionamento no totem, já que novas chamadas são proibidas. | RF-030, PN-11, UC-001, UC-013 |
| RN-018 | Exigência do professor | Atendimentos já iniciados no encerramento devem ser concluídos. | RF-022, RF-040, UC-008, UC-013 |
| RN-019 | Exigência do professor | As senhas restantes na fila devem ser descartadas no encerramento. Validar separadamente o tratamento de senhas já chamadas, porém sem atendimento iniciado às 17h. | RF-041, PN-11, UC-013 |

## Parâmetros de simulação

| ID | Classificação | Regra | Referências |
| --- | --- | --- | --- |
| RN-020 | Exigência do professor | Na simulação, SP tem média de 15 minutos com variação de 5 minutos para mais ou para menos em igual distribuição. SG tem média de 5 minutos com variação de 3 minutos para mais ou para menos em igual distribuição. A granularidade do sorteio (contínua ou em passos) fica a validar. | RF-045, PN-14 |
| RN-021 | Exigência do professor | Na simulação de SE, 95% dos atendimentos duram 1 minuto e os outros 5% duram 5 minutos. | RF-045 |
| RN-022 | Exigência do professor | Na simulação, aproximadamente 5% das senhas emitidas não são atendidas. Na operação real, os tempos vêm dos eventos efetivamente registrados. Uma senha real só deixa de ser atendida por um desfecho operacional previsto, como não comparecimento ou descarte no fechamento da fila. Nenhuma senha real é descartada por sorteio. | RF-025, RF-041, RF-045, UC-008, UC-009, UC-013 |

## Concorrência e painel

| ID | Classificação | Regra | Referências |
| --- | --- | --- | --- |
| RN-023 | Exigência do professor | Duas solicitações simultâneas não podem atribuir a mesma senha a dois atendentes. Chamadas e emissões simultâneas devem preservar a alternância da fila e a numeração, respectivamente. | RF-013, RF-017, RNF-012, UC-001, UC-005 |
| RN-024 | Proposta de implementação | Usar transações MySQL e o bloqueio `FOR UPDATE` indicado no README para serializar a seleção e a atualização da fila. Reservar a sequência e gravar a senha atomicamente durante a emissão. | RNF-013, RNF-014, UC-001, UC-005 |
| RN-025 | Exigência do professor | O painel deve atualizar automaticamente as últimas cinco senhas chamadas com o guichê de cada uma. Cada chamada tem aviso visual e sonoro. A próxima senha em espera só pode aparecer depois de chamada. | RF-026 a RF-028, RNF-030, PN-10, UC-010 |
| RN-026 | Decisão técnica estabelecida | A arquitetura usa API REST em Node.js 22 LTS com Express, MySQL 8.0 e interfaces React 19 com Vite. | README, RNF-034 |

## Relatórios e auditoria

| ID | Classificação | Regra | Referências |
| --- | --- | --- | --- |
| RN-027 | Exigência do professor | O gestor deve ter relatórios diários e mensais com totais de senhas emitidas e atendidas, no geral e por tipo, além de relatório detalhado de senhas. | RF-031, RF-042, UC-014, UC-015 |
| RN-028 | Exigência do professor | O gestor deve ter acesso ao tempo médio de atendimento e a indicadores de desempenho. A média de atendimento usa a duração entre início e finalização dos atendimentos concluídos. Indicadores adicionais e regras de agregação por período ficam a validar. | RF-033, RF-043, PN-12, UC-014, UC-015, UC-017 |
| RN-029 | Exigência do professor | O detalhamento e a auditoria devem permitir identificar a senha, o atendente e o guichê responsáveis quando houver, e registrar a hora da primeira chamada, da segunda quando houver, do início e da finalização do atendimento. | RF-034, RF-039, RF-044, RNF-022, UC-014 a UC-016 |
| RN-030 | Exigência do professor | Quando a senha não tiver sido atendida, os campos de início e finalização do atendimento devem aparecer em branco no relatório. Chamadas efetivamente realizadas continuam registradas. Exibir atendente e guichê quando já houver atribuição, identificando a responsabilidade pela chamada. | RF-042, RF-044, UC-014 a UC-016 |
