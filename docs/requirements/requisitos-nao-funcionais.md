# Etapa 02.2 — Requisitos não funcionais do nassauTickets

## Objetivo e escopo

Definir as condições de qualidade e operação do totem, do painel de chamadas, do terminal de atendimento e da API do nassauTickets. As referências são o [README.md](../../README.md) e a [etapa 02.1 — Requisitos funcionais](requisitos-funcionais.md).

**Especificação** identifica uma exigência fundamentada nas referências ou na especificação do professor. A stack é uma decisão técnica estabelecida no README, detalhada em RN-026. **Proposta técnica** identifica um controle, uma solução ou um critério de verificação a validar. Os identificadores `RF` e `PN` remetem à etapa 02.1. Os identificadores `PNF` remetem às decisões pendentes desta etapa. Os identificadores `RN` remetem às [regras de negócio](regras-de-negocio.md). Os [casos de uso](casos-de-uso.md) vinculam esses requisitos aos fluxos que os exercitam.

## Segurança

| ID | Classificação | Requisito não funcional | Referência ou pendência |
| --- | --- | --- | --- |
| RNF-001 | Especificação | As operações de chamar senhas, iniciar atendimentos e encerrá-los só devem ser executadas por atendentes autenticados. | RF-001, PN-01 |
| RNF-002 | Especificação | As operações de cadastro e o acesso aos relatórios gerenciais devem ser restritos ao perfil de gestor, atribuído a um único atendente. | RF-002, RF-003 |
| RNF-003 | Proposta técnica | A API deve validar a autenticação e a autorização aplicável em cada requisição a uma rota protegida, inclusive quando ela for chamada diretamente, e negar o acesso quando a verificação falhar. | RNF-001, RNF-002, PNF-01 |
| RNF-004 | Proposta técnica | Se o login usar senha, a credencial deve ser armazenada apenas como hash gerado por algoritmo próprio para senhas, com salt individual e custo configurável. | RNF-001, PNF-01 |
| RNF-005 | Proposta técnica | A API deve validar no servidor o tipo, o formato, os campos obrigatórios e os valores permitidos das entradas antes de executar a operação. As respostas de validação devem identificar a entrada inválida sem expor detalhes internos. | RF-012, RF-023 |
| RNF-006 | Proposta técnica | As consultas ao MySQL devem usar parâmetros vinculados para valores externos. Elementos SQL que não aceitem parâmetros, como nomes de colunas de ordenação, devem vir de uma lista permitida definida na aplicação. | Proteção contra SQL Injection |
| RNF-007 | Proposta técnica | Credenciais, chaves e segredos da aplicação devem ser fornecidos ao backend por variáveis de ambiente. Arquivos de exemplo versionados devem usar valores fictícios, e os segredos devem ficar fora do repositório, dos logs e do código entregue ao navegador. | PNF-01 |
| RNF-008 | Proposta técnica | As interfaces web e a API devem usar HTTPS no ambiente de operação para proteger as comunicações entre os clientes e o servidor. | PNF-01 |

## Desempenho

| ID | Classificação | Requisito não funcional | Referência ou pendência |
| --- | --- | --- | --- |
| RNF-009 | Proposta técnica | A API deve ser avaliada quanto à latência e à taxa de erros das operações de emissão, chamada, início, encerramento e consulta de relatórios, sob carga representativa do uso simultâneo. Os critérios quantitativos dependem das metas de operação aprovadas. | RF-011, RF-020 a RF-022, RF-031, PNF-02 |
| RNF-010 | Proposta técnica | A avaliação de desempenho deve medir o intervalo entre a confirmação da chamada e sua apresentação no painel, incluindo a entrega do aviso sonoro. | RF-026, RF-027, PNF-02 |
| RNF-011 | Proposta técnica | Os índices do MySQL devem ser definidos a partir dos filtros e ordenações das consultas de fila, histórico e relatórios. Os planos de execução devem ser revisados com volume de dados representativo antes de fixar o conjunto de índices. | RF-016, RF-031, RF-034, PNF-02 |

## Concorrência e integridade

| ID | Classificação | Requisito não funcional | Referência ou pendência |
| --- | --- | --- | --- |
| RNF-012 | Especificação | Chamadas concorrentes de guichês distintos devem preservar a alternância definida para a fila e impedir que uma mesma senha em espera seja selecionada para mais de um guichê. | RF-016, RF-017, RN-023, PN-07, PN-08 |
| RNF-013 | Proposta técnica | A seleção da próxima senha e o registro da chamada devem ocorrer na mesma transação MySQL, com `SELECT ... FOR UPDATE` sobre os registros que precisam ser protegidos. Se a alternância tiver estado compartilhado, a leitura e a atualização desse estado devem ser sincronizadas com a seleção. Falhas devem provocar reversão da transação. | RN-024, RF-016, RF-017 |
| RNF-014 | Proposta técnica | A emissão deve reservar a sequência e gravar a senha na mesma transação. O MySQL deve impor unicidade ao código da senha com uma restrição `UNIQUE`. A reserva deve respeitar a sequência diária de cada tipo. | RF-013, RN-010, RN-023, PN-05, PNF-03 |
| RNF-015 | Proposta técnica | O MySQL deve impor integridade referencial entre as entidades relacionadas ao atendimento por chaves estrangeiras, conforme a modelagem e as regras aprovadas para preservação do histórico. | RF-020 a RF-023, PNF-03 |
| RNF-016 | Proposta técnica | Cada transição deve validar o estado vigente da senha e persistir a mudança de forma atômica, para que requisições simultâneas não apliquem transições incompatíveis. | RF-023, RN-011, PN-09 |

## Disponibilidade e recuperação de falhas e desastres

| ID | Classificação | Requisito não funcional | Referência ou pendência |
| --- | --- | --- | --- |
| RNF-017 | Proposta técnica | A disponibilidade do totem, da API, do painel e do terminal deve ser avaliada nas janelas de operação aprovadas. | RF-029, PN-11, PNF-04 |
| RNF-018 | Proposta técnica | O sistema deve confirmar a emissão, a chamada ou a mudança de estado somente após a persistência bem-sucedida no MySQL. O estado confirmado deve permanecer disponível após reinicializações da aplicação. | RF-013, RF-020 a RF-023, PNF-04 |
| RNF-019 | Proposta técnica | Ao detectar falha de comunicação, as interfaces devem informar a indisponibilidade da operação ou que seu resultado ainda é desconhecido. Quando a conexão voltar, o fluxo deve permitir verificar o resultado antes de repetir uma operação de escrita. | RF-011, RF-020 a RF-022, PNF-04 |
| RNF-020 | Proposta técnica | Os dados operacionais e os registros de auditoria devem ser incluídos em backups do MySQL armazenados com acesso restrito e separados da instância de origem. | RF-034, PNF-04, PNF-05 |
| RNF-021 | Proposta técnica | O procedimento de recuperação deve cobrir perda da instância MySQL, restauração a partir de backup e retomada da aplicação. Deve ser documentado e testado em ambiente isolado, com verificação da integridade dos dados e medição do tempo de recuperação e da perda de dados observada. | PNF-04 |

## Auditoria

| ID | Classificação | Requisito não funcional | Referência ou pendência |
| --- | --- | --- | --- |
| RNF-022 | Especificação | Os registros de auditoria das operações abrangidas devem ser mantidos em armazenamento persistente. | RF-034, RN-029, PN-13 |
| RNF-023 | Proposta técnica | Para operações transacionais que exigirem auditoria, o evento correspondente deve ser persistido com a mudança de negócio na mesma transação, de modo que nenhum dos registros seja confirmado isoladamente. | RF-034, PN-13 |
| RNF-024 | Proposta técnica | Cada evento auditado deve ser rastreável por tipo, data e hora, entidade afetada e identificador interno do responsável quando ele for conhecido. Credenciais e segredos devem ficar fora dos registros. | RF-035, PN-13, PNF-05 |
| RNF-025 | Proposta técnica | Os registros devem ser protegidos contra alteração e exclusão por usuários da operação. A leitura e a aplicação da política de retenção devem exigir permissões específicas. | RF-034, RF-036, PN-13, PNF-05 |

## LGPD e privacidade

| ID | Classificação | Requisito não funcional | Referência ou pendência |
| --- | --- | --- | --- |
| RNF-026 | Especificação | A emissão pelo totem deve preservar o anonimato do cliente durante o fluxo de obtenção da senha. | README, RF-011 |
| RNF-027 | Proposta técnica | A coleta de dados pessoais deve se limitar aos campos necessários para as finalidades operacionais aprovadas. O fluxo de fila é proposto sem vínculo com prontuários, exames ou identificadores pessoais do cliente. | RF-011, PNF-05 |
| RNF-028 | Proposta técnica | O painel público deve limitar a identificação da chamada ao código da senha e ao guichê, inclusive no áudio caso o anúncio seja falado. | RF-026, RF-027, PN-10 |
| RNF-029 | Proposta técnica | As finalidades de tratamento dos dados pessoais devem ser documentadas. O sistema deve aplicar os prazos e procedimentos aprovados para descarte ou anonimização, considerando cadastros, registros de auditoria e backups. | PN-13, PNF-05 |

## Usabilidade e acessibilidade

| ID | Classificação | Requisito não funcional | Referência ou pendência |
| --- | --- | --- | --- |
| RNF-030 | Especificação | O anúncio de cada chamada deve combinar aviso visual e sonoro. O aviso visual deve identificar a senha chamada e o guichê de destino. | RF-026, RF-027, RN-025 |
| RNF-031 | Proposta técnica | Os fluxos interativos devem permitir navegação por teclado com foco visível, usar rótulos compreensíveis e anunciar mensagens de erro e confirmação a tecnologias assistivas. | PNF-06 |
| RNF-032 | Proposta técnica | As interfaces devem comunicar estados sem depender apenas de cor. O totem e o painel devem ter contraste e legibilidade verificados nas condições previstas de uso, e os controles do totem devem ser verificáveis com interação por toque. | PN-10, PNF-06 |
| RNF-033 | Proposta técnica | O totem e o terminal devem usar linguagem clara em português e apresentar retorno compreensível quando uma operação for concluída, rejeitada ou ficar indisponível. | RF-015, RF-019, RF-030 |

## Manutenibilidade, testabilidade e arquitetura

| ID | Classificação | Requisito não funcional | Referência ou pendência |
| --- | --- | --- | --- |
| RNF-034 | Especificação | O projeto deve manter a API REST em Node.js 22 LTS com Express, a persistência relacional em MySQL 8.0 e a aplicação web em React 19 com Vite. | README, RN-026 |
| RNF-035 | Proposta técnica | O backend deve organizar o código por responsabilidades, separando contrato HTTP, regras de negócio e acesso a dados. As regras de fila, expediente e estados devem ter uma implementação de referência no backend, compartilhada pelas operações que as aplicam. | RF-016, RF-023, RF-029 |
| RNF-036 | Proposta técnica | Os testes automatizados devem cobrir as regras críticas e a autorização de rotas protegidas. Testes de integração com MySQL devem verificar chamadas e emissões concorrentes, unicidade e reversão de transações. A simulação deve ser testável com dados sintéticos isolados da operação real. | RNF-003, RNF-012 a RNF-016, RN-022 |
| RNF-037 | Proposta técnica | A documentação técnica deve acompanhar as mudanças no sistema e registrar configuração por ambiente, execução local, contratos da API, alterações do esquema do banco, execução dos testes e recuperação a partir de backups. | RNF-007, RNF-021, RNF-034, RNF-036 |

## Decisões pendentes

| ID | Tema | Decisão a validar |
| --- | --- | --- |
| PNF-01 | Autenticação e configuração segura | Definir o mecanismo de autenticação, as regras de sessão e, se houver senha local, o algoritmo e os parâmetros do hash. Definir também como será feito o provisionamento de segredos e certificados por ambiente. Relaciona-se à PN-01. |
| PNF-02 | Desempenho e capacidade | Definir metas de latência e taxa de erros da API por operação, intervalo aceitável até o aviso no painel, volumes de dados, carga simultânea de terminais e requisições e cenário de medição. |
| PNF-03 | Restrições e vínculos | Definir a modelagem das chaves e as políticas de atualização e exclusão de dados vinculados ao histórico, preservando a unicidade e a sequência diária por tipo de RN-010. Relaciona-se à PN-05. |
| PNF-04 | Disponibilidade e recuperação | Aprovar o indicador e a meta de disponibilidade, a janela de medição e o tratamento de manutenções. Definir tempo máximo de recuperação (RTO), perda de dados aceitável (RPO), frequência dos backups e dos testes de restauração e procedimento de retomada. Relaciona-se à PN-11. |
| PNF-05 | Privacidade, auditoria e retenção | Definir dados pessoais indispensáveis e respectivas finalidades, eventos e campos auditáveis, perfis de acesso, prazos de retenção por tipo de dado, inclusive auditoria e backups, e procedimentos de descarte ou anonimização. Relaciona-se à PN-13. |
| PNF-06 | Aceitação de acessibilidade | Definir os critérios de conformidade e as condições de validação do totem, do painel e do terminal, incluindo dispositivos, tecnologias assistivas e ambiente de leitura. |
