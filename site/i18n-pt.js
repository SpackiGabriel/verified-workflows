// English source strings are the canonical fallback. Translation is presentation only.
export const copy = Object.fromEntries(
String.raw
`An interactive, evidence-backed investigation of duplicate payments by Gabriel Spacki.|Uma investigação interativa, fundamentada em evidências, sobre pagamentos duplicados, por Gabriel Spacki.
Main navigation|Navegação principal
Skip to content|Pular para o conteúdo
Trace lab|Laboratório de traces
Evidence|Evidências
An engineering investigation by|Uma investigação de engenharia por
By|Por
Two processes send the same payment. Reproduced in PostgreSQL, modeled in TLA+, and corrected.|Dois processos enviam o mesmo pagamento. Reproduzido em PostgreSQL, modelado em TLA+ e corrigido.
Intended: $100 (USD)|Intenção: US$ 100
One payment.|Um pagamento.
Two transfers.|Duas transferências.
Two processes see the same pending transfer. Both send it. I reproduced the failure in PostgreSQL, modeled it in TLA+, and tested a corrected protocol.|Dois processos encontram a mesma transferência pendente. Ambos a enviam. Reproduzi a falha no PostgreSQL, modelei o sistema em TLA+ e testei um protocolo corrigido.
Observed results in the concurrent execution experiment|Resultados observados no experimento de execução concorrente
Before · two transfers|Antes · duas transferências
After · one transfer|Depois · uma transferência
Play the 18-second demo|Ver a demonstração de 18 segundos
Why I built this|Por que fiz isso?
Independent executions|Execuções independentes
Observed: two transfers|Observado: duas transferências
Corrected execution|Execução corrigida
Separate run: one transfer|Execução separada: uma transferência
At most one transfer|No máximo uma transferência
Invariant violated|Invariante violado
One intention, no external transfer yet.|Uma intenção, ainda sem transferência externa.
The API sees a pending payment.|A API encontra um pagamento pendente.
The worker sees the same pending payment.|O worker encontra o mesmo pagamento pendente.
The API commits the first transfer.|A API efetiva a primeira transferência.
The local record catches up.|O registro local é atualizado.
A second external transfer breaks the invariant.|A segunda transferência externa viola o invariante.
The ledger cannot undo money already sent.|O registro contábil não desfaz o dinheiro já enviado.
Two transfers for one intention.|Duas transferências para uma intenção.
A new, independent execution starts at zero.|Uma nova execução independente começa do zero.
The API records the intention instead of sending money.|A API registra a intenção em vez de enviar dinheiro.
The durable outbox is the handoff.|A outbox durável faz a passagem de responsabilidade.
The worker claims the operation atomically.|O worker reserva a operação atomicamente.
Only the successful claimant may send.|Apenas o worker que reservou a operação pode enviar.
The second worker cannot claim the running job.|O segundo worker não consegue reservar a tarefa em execução.
One provider transfer commits.|Uma transferência é efetivada pelo provedor.
The local ledger records the confirmed outcome.|O registro local guarda o resultado confirmado.
One transfer in this observed execution.|Uma transferência nesta execução observada.
Inspect the traces|Explorar os traces
failure scenarios /|cenários de falha /
generated schedules /|escalonamentos gerados /
finite model states|estados do modelo finito
The $100 experiment (USD)|O experimento de US$ 100
Before → after|Antes → depois
One intended transfer can produce two external transfers. A separate corrected execution sends it once.|Uma intenção de transferência pode gerar duas transferências externas. Uma execução corrigida, separada, a envia uma vez.
Intent|Intenção
One instruction|Uma instrução
Pending|Pendente
Confirmation|Confirmação
Durable outbox|Outbox durável
Worker|Worker
Background job|Tarefa em segundo plano
Provider|Provedor
0 transfers|0 transferências
Local ledger|Razão local
0 entries|0 lançamentos
Provider journal|Registro do provedor
External transfer|Transferência externa
Waiting for execution|Aguardando execução
Ready to replay|Pronto para reproduzir
Watch the two executions unfold. No real money moves.|Acompanhe as duas execuções. Nenhum dinheiro real é movimentado.
Play experiment|Reproduzir experimento
Previous event|Evento anterior
Next event|Próximo evento
Experiment event|Evento do experimento
Two separate recorded runs · time compressed|Duas execuções registradas · tempo comprimido
Raw trace ↗|Trace bruto (original) ↗
The interactive replay requires JavaScript. The observed before/after results and source are available above.|A reprodução interativa requer JavaScript. Os resultados observados e o código-fonte estão disponíveis acima.
Verification results|Resultados da verificação
failure scenarios|cenários de falha
Race, lost response, worker crash|Concorrência, resposta perdida e queda do worker
generated schedules|escalonamentos gerados
Property-based tests|Testes baseados em propriedades
reachable states|estados alcançáveis
Across 3 corrected finite TLC searches|Em 3 buscas finitas no TLC do modelo corrigido
Read the results|Ler os resultados
What changed?|O que mudou?
Persist the intent and outbox together. Claim the work atomically. Reuse the operation key. Recover unknown outcomes before recording completion.|Persista a intenção e a outbox juntas. Reserve a execução atomicamente. Reutilize a chave da operação. Recupere resultados desconhecidos antes de registrar a conclusão.
Read the protocol|Ler o protocolo
What does this establish?|O que isso demonstra?
Finite model safety and observed behavior of a reference implementation with a controlled provider. It does not prove production-wide exactly-once delivery or liveness.|Segurança do modelo finito e comportamento observado de uma implementação de referência com provedor controlado. Isso não prova entrega exatamente uma vez em produção nem vivacidade.
Read the assumptions and limitations|Ler as premissas e limitações
Full investigation|Investigação completa
Reproduce the experiments|Reproduzir os experimentos
An interactive investigation of concurrency, ambiguous outcomes, and payment safety.|Uma investigação interativa sobre concorrência, resultados ambíguos e segurança de pagamentos.
Once, Maybe — Full Investigation|Once, Maybe — Investigação completa
Engineering investigation · Gabriel Spacki|Investigação de engenharia · Gabriel Spacki
Evidence ↗|Evidências ↗
A DISTRIBUTED SYSTEMS INVESTIGATION|UMA INVESTIGAÇÃO DE SISTEMAS DISTRIBUÍDOS
5 MIN READ + LAB|5 MIN DE LEITURA + LABORATÓRIO
The Anatomy of|Anatomia de
a|um
Double Payment.|pagamento duplicado.
One intention. One hundred dollars. Two transfers. Follow a failure from the first interleaving to a formally checked protocol, then put the implementation under stress.|Uma intenção. Cem dólares. Duas transferências. Acompanhe uma falha desde o primeiro entrelaçamento de ações até um protocolo verificado formalmente, depois submeta a implementação a condições adversas.
One intended transfer of 100 dollars can result in two transfers of 100 dollars|Uma intenção de transferência de 100 dólares americanos pode resultar em duas transferências de 100 dólares americanos
INTENDED|PREVISTO
one instruction|uma instrução
UNSAFE EXECUTION|EXECUÇÃO INSEGURA
two external effects|dois efeitos externos
A fictional transfer, investigated with executable specifications and a real PostgreSQL database.|Uma transferência fictícia, investigada com especificações executáveis e um banco PostgreSQL real.
Chapters|Capítulos
IN THIS INVESTIGATION|NESTA INVESTIGAÇÃO
The bug|A falha
Modeling the system|Modelagem do sistema
Finding a counterexample|Encontrando um contraexemplo
Redesigning the protocol|Redesenhando o protocolo
Beyond the model|Além do modelo
What did we actually prove?|O que de fato provamos?
Read the argument. Inspect the execution. Reproduce the result.|Leia o argumento. Examine a execução. Reproduza o resultado.
THE BUG|A FALHA
Both are right.|Ambos têm razão.
Together, they are wrong.|Juntos, estão errados.
The API and a background worker can both observe the same pending transfer. Each makes a locally reasonable decision: send $100 to the provider. A read does not reserve the right to act. Between that read and the external request, another participant can make the same decision.|A API e um worker em segundo plano podem observar a mesma transferência pendente. Cada um toma uma decisão localmente razoável: enviar US$ 100 ao provedor. Uma leitura não reserva o direito de agir. Entre essa leitura e a requisição externa, outro participante pode tomar a mesma decisão.
The invariant|O invariante
For every intention, the number of effective external transfers must be at most one.|Para cada intenção, o número de transferências externas efetivas deve ser no máximo um.
Choose a scenario and walk through the execution. The lab reads generated evidence; it never fills gaps with invented states.|Escolha um cenário e percorra a execução. O laboratório lê evidências geradas; nunca preenche lacunas com estados inventados.
EXECUTION LAB / 01|LABORATÓRIO DE EXECUÇÃO / 01
Inspect the trace|Explorar o trace
Loading evidence|Carregando evidências
Formal checker|Verificador formal
PostgreSQL experiment|Experimento PostgreSQL
Failure scenario|Cenário de falha
Concurrent execution|Execução concorrente
Lost response|Resposta perdida
Crash before local commit|Queda antes do commit local
Protocol|Protocolo
Vulnerable|Vulnerável
Corrected|Corrigido
Compare|Comparar
Reset trace|Reiniciar trace
Reset|Reiniciar
Previous step|Passo anterior
Play trace|Reproduzir trace
Play|Reproduzir
Next step|Próximo passo
Trace step|Passo do trace
Evidence has not been loaded.|As evidências ainda não foram carregadas.
MODELING THE SYSTEM|MODELAGEM DO SISTEMA
Turn an intuition into a property.|Transforme uma intuição em uma propriedade.
A model removes HTTP syntax, connection pools, and business rules so that the relevant state and possible transitions remain. It lets us ask a question about all executions in a defined scope, instead of one handpicked schedule.|Um modelo remove a sintaxe HTTP, os pools de conexões e as regras de negócio para preservar os estados relevantes e as transições possíveis. Assim podemos fazer uma pergunta sobre todas as execuções dentro de um escopo definido, em vez de escolher um único escalonamento.
STATE|ESTADO
What the system currently knows.|O que o sistema sabe no momento.
TRANSITION|TRANSIÇÃO
One allowed change to that state.|Uma alteração permitida nesse estado.
NONDETERMINISM|NÃO DETERMINISMO
Participants may act in different orders.|Os participantes podem agir em ordens diferentes.
INVARIANT|INVARIANTE
Must hold in every reachable state.|Deve valer em todos os estados alcançáveis.
The checker explores the permitted behavior of the specification. Safety means nothing forbidden happens; liveness means something desirable eventually happens. Here, refusing an unsafe retry may preserve safety while delaying completion.|O verificador explora o comportamento permitido pela especificação. Segurança (safety) significa que nada proibido acontece; vivacidade (liveness) significa que algo desejável acaba acontecendo. Aqui, recusar uma nova tentativa insegura pode preservar a segurança enquanto adia a conclusão.
Inspect the actual specification|Examinar a especificação original
The source and reproduction instructions are in the repository's models directory.|O código-fonte e as instruções de reprodução estão no diretório models do repositório.
Specification preview unavailable.|Prévia da especificação indisponível.
FINDING A COUNTEREXAMPLE|ENCONTRANDO UM CONTRAEXEMPLO
A failure is a path, not a prediction.|Uma falha é um caminho, não uma previsão.
A counterexample is a concrete sequence of allowed transitions that reaches a state violating a property. It is evidence that the model permits bad behavior, not an estimate of how often that behavior occurs in production.|Um contraexemplo é uma sequência concreta de transições permitidas que alcança um estado que viola uma propriedade. É evidência de que o modelo permite um comportamento indesejado, não uma estimativa da frequência desse comportamento em produção.
Explore concurrency ↗|Explorar concorrência ↗
Explore lost reply ↗|Explorar resposta perdida ↗
Explore crash ↗|Explorar queda ↗
Formal results are loaded from generated artifacts.|Os resultados formais são carregados a partir dos artefatos gerados.
REDESIGNING THE PROTOCOL|REDESENHANDO O PROTOCOLO
Make uncertainty durable.|Torne a incerteza durável.
Separate the business intention, the request to the provider, and the evidence of its outcome. A timeout says that a response was not received. It says nothing conclusive about whether money moved.|Separe a intenção de negócio, a requisição ao provedor e a evidência de seu resultado. Um timeout indica que uma resposta não foi recebida. Não permite concluir se o dinheiro foi movimentado.
Record the intention.|Registre a intenção.
Persist the immutable operation and its stable idempotency key together with an outbox entry in one transaction.|Persista a operação imutável e sua chave de idempotência estável junto com um registro de outbox em uma transação.
Claim work atomically.|Reserve a execução atomicamente.
Only a successful claimant can begin a normal execution. The API records work; the worker executes it.|Apenas quem obtém a reserva pode iniciar uma execução normal. A API registra a tarefa; o worker a executa.
Send with the same key.|Envie com a mesma chave.
Retries must refer to the same operation and identical parameters, under an explicit provider deduplication contract.|As novas tentativas devem se referir à mesma operação e a parâmetros idênticos, sob um contrato explícito de desduplicação do provedor.
Preserve unknown outcomes.|Preserve resultados desconhecidos.
Recover through authoritative lookup or an explicitly safe same-key request. Never silently replace an unresolved intention.|Recupere por consulta a uma fonte autoritativa ou por uma requisição explicitamente segura com a mesma chave. Nunca substitua silenciosamente uma intenção não resolvida.
Complete atomically.|Conclua atomicamente.
Record verified external evidence and a unique local ledger entry in one transaction; repeated confirmations are harmless.|Registre a evidência externa verificada e um lançamento único no razão local em uma transação; confirmações repetidas são inofensivas.
Provider contract|Contrato do provedor
Deduplication must be atomic, scoped to the operation, and retained throughout the recovery window. If the guarantee cannot be established, automatic resend must stop.|A desduplicação deve ser atômica, restrita à operação e mantida por toda a janela de recuperação. Se a garantia não puder ser estabelecida, o reenvio automático deve parar.
Compare the protocols in the lab ↑|Comparar protocolos no laboratório ↑
BEYOND THE MODEL|ALÉM DO MODELO
The database gets a vote.|O banco de dados também decide.
Correctness of an abstract protocol does not establish correctness of SQL transactions, error handling, or the provider adapter. We exercise those boundaries with an actual PostgreSQL database, controlled interleavings, and a fictitious provider that can accept an operation while dropping its reply.|A correção de um protocolo abstrato não estabelece a correção das transações SQL, do tratamento de erros ou do adaptador do provedor. Testamos essas fronteiras com um banco PostgreSQL real, entrelaçamentos controlados e um provedor fictício capaz de aceitar uma operação e descartar sua resposta.
Property-based tests vary adversarial schedules and check invariants against observed state. A finite number of passing tests is empirical evidence; it cannot replace the model check or a proof that the implementation refines the model.|Testes baseados em propriedades variam escalonamentos adversariais e verificam invariantes sobre o estado observado. Um número finito de testes aprovados é evidência empírica; não substitui a verificação do modelo nem uma prova de que a implementação refina o modelo.
Implementation results are loaded from generated artifacts.|Os resultados da implementação são carregados a partir dos artefatos gerados.
Inspect PostgreSQL execution traces ↑|Explorar os traces de execução do PostgreSQL ↑
WHAT DID WE ACTUALLY PROVE?|O QUE DE FATO PROVAMOS?
Read the boundary of the claim.|Entenda os limites da conclusão.
The formal check addresses a specified transition system under its assumptions and exploration limits. The integration experiments address this reference implementation with a controlled provider. Neither establishes an unrestricted production guarantee, nor proves that a real payment network implements the assumed idempotency contract.|A verificação formal trata de um sistema de transições especificado, sob suas premissas e limites de exploração. Os experimentos de integração tratam desta implementação de referência com provedor controlado. Nenhum estabelece uma garantia irrestrita em produção, nem prova que uma rede real de pagamentos implementa o contrato de idempotência presumido.
Loading evidence provenance.|Carregando a proveniência das evidências.
Reproduce the evidence|Reproduzir as evidências
The raw checker traces, normalized visual data, and executable experiments are available below. The interactive view is a presentation of those artifacts.|Os traces brutos do verificador, os dados visuais normalizados e os experimentos executáveis estão disponíveis abaixo. A visualização interativa é uma apresentação desses artefatos.
Formal evidence JSON ↗|JSON de evidência formal (original) ↗
Implementation evidence JSON ↗|JSON de evidência da implementação (original) ↗
TLA+ specification ↗|Especificação TLA+ (original) ↗
Source and reproduction commands ↗|Código e comandos de reprodução (originais) ↗
Further reading|Leituras complementares
Evidence over intuition.|Evidências acima da intuição.
Back to top ↑|Voltar ao topo ↑
Once, Maybe — Design review|Once, Maybe — Revisão de design
Three visual directions for the Once, Maybe investigation.|Três direções visuais para a investigação Once, Maybe.
Local design review|Revisão local de design
Proof bench|Bancada de verificação
Split composition, physical nodes and animated payment tokens. The failure and outcome are readable side by side.|Composição dividida, nós físicos e fichas de pagamento animadas. A falha e o resultado podem ser lidos lado a lado.
Open proof bench|Abrir bancada de verificação
Film strip|Sequência de filme
A wide, centered stage prioritizes the execution as a cinematic sequence.|Um palco amplo e centralizado prioriza a execução como sequência cinematográfica.
Open film strip|Abrir sequência de filme
Audit sheet|Folha de auditoria
A crisp paper interface with a ledger grid and square instrument cells.|Uma interface em papel com grade contábil e células quadradas de instrumentação.
Open audit sheet|Abrir folha de auditoria
All amounts in USD.|Todos os valores em USD.
Original evidence and code (English)|Evidências e código originais (inglês)
Original state identifiers and values|Identificadores e valores de estado originais
Language|Idioma
Original: {value}|Original: {value}
Records|Grava
Executes|Executa
Claims|Reserva
Waiting|Aguarda
Outbox complete|Outbox concluída
Outbox claimed|Outbox reservada
Duplicate external effect|Efeito externo duplicado
One external effect observed|Um efeito externo observado
Transfer committed|Transferência efetivada
Corrected run|Execução corrigida
Vulnerable run|Execução vulnerável
After|Depois
Before|Antes
event {n} of {total}|evento {n} de {total}
 · invariant violated| · invariante violado
 · one transfer observed| · uma transferência observada
{n} transfer|{n} transferência
{n} transfers|{n} transferências
{n} ledger entry|{n} lançamento no razão
{n} ledger entries|{n} lançamentos no razão
{n} entry|{n} lançamento
{n} entries|{n} lançamentos
{protocol} execution. {action}. {amount} transferred. {ledger}.|Execução {protocol}. {action}. {amount} transferidos. {ledger}.
Replay|Repetir
Replay experiment|Repetir experimento
Pause|Pausar
Pause experiment|Pausar experimento
Replay unavailable|Reprodução indisponível
The recorded trace could not be loaded. Open the raw evidence or reproduce the experiment from source.|Não foi possível carregar o trace registrado. Abra a evidência bruta ou reproduza o experimento a partir do código-fonte.
At most one external effect|No máximo um efeito externo
At most one ledger entry|No máximo um lançamento no razão
If uncertain, protect durable intent|Em caso de incerteza, proteja a intenção durável
If completed, effect and ledger agree|Se concluído, efeito e razão são consistentes
TLC counterexample|Contraexemplo do TLC
TLC reachability witness|Testemunho de alcançabilidade do TLC
PostgreSQL execution|Execução PostgreSQL
vulnerable|vulnerável
corrected|corrigido
model-check|verificação de modelo
integration|integração
{n} of {total}|{n} de {total}
 · held at end| · mantido no último passo
EXTERNAL EFFECT|EFEITO EXTERNO
External effect (USD)|Efeito externo (USD)
Ledger entries|Lançamentos no razão
Local status|Estado local
Execution order; select an event to inspect it|Ordem de execução; selecione um evento para examiná-lo
Database|Banco
Recovery|Recuperação
Step {n}: {actor} — {action}|Passo {n}: {actor} — {action}
STEP {n} / {actor}|PASSO {n} / {actor}
STATE BEFORE → AFTER|ESTADO ANTES → DEPOIS
STATE BEFORE → AFTER · ORIGINAL VALUES|ESTADO ANTES → DEPOIS · VALORES ORIGINAIS
Variable|Variável
Inspect {n} additional state variables|Examinar mais {n} variáveis de estado
 — violated| — violado
 — not reported| — não informado
 — holds| — válido
Raw TLC output ↗|Saída bruta do TLC (original) ↗
Separate exhaustive safety check ↗|Verificação exaustiva de segurança separada (original) ↗
Evidence unavailable|Evidências indisponíveis
No generated trace is available for this selection. Run the corresponding experiment to produce it.|Nenhum trace gerado está disponível para esta seleção. Execute o experimento correspondente para produzi-lo.
One comparison trace is unavailable.|Um dos traces de comparação está indisponível.
Step {n} of {total}|Passo {n} de {total}
No trace|Sem trace
Aligned by step index, not wall-clock time. Each panel is a separate execution.|Alinhado por índice de passo, não por tempo real. Cada painel é uma execução separada.
Time flows downward. Lines show event order, not message causality. Highlighted cells changed in the selected transition.|O tempo flui para baixo. As linhas mostram a ordem dos eventos, não a causalidade das mensagens. As células destacadas mudaram na transição selecionada.
Missing evidence is not a passing result.|Ausência de evidência não equivale a aprovação.
{protocol}: step {n}, {actor}, {action}. {result}|{protocol}: passo {n}, {actor}, {action}. {result}
Violated: {failures}|Violados: {failures}
All reported invariants hold.|Todos os invariantes informados são válidos.
Pause trace|Pausar trace
Generated {kind} evidence unavailable.|Evidência gerada ({kind}) indisponível.
formal|formal
implementation|implementação
EXPORTED RUNS|EXECUÇÕES EXPORTADAS
CORRECTED MODEL — COMPLETED STATE-SPACE SEARCHES|MODELO CORRIGIDO — BUSCAS CONCLUÍDAS NO ESPAÇO DE ESTADOS
Scenario|Cenário
Distinct states|Estados distintos
Queue remaining|Restantes na fila
Raw result|Resultado bruto
Pass ↗|Aprovado ↗
Inspect ↗|Examinar ↗
race|concorrência
lost-response|resposta perdida
crash|queda
A reachability witness is a separate check of a deliberately negated goal. Its counterexample establishes that the goal is reachable; it does not prove liveness.|Um testemunho de alcançabilidade é uma verificação separada de um objetivo deliberadamente negado. Seu contraexemplo estabelece que o objetivo é alcançável; não prova vivacidade.
{count} exported runs across {sources} evidence sources. Read the source artifacts for the exact scope and outcomes.|{count} execuções exportadas de {sources} fontes de evidência. Consulte os artefatos originais para conhecer o escopo e os resultados exatos.
CHECKER|VERIFICADOR
SUPPLEMENTAL CHECKS|VERIFICAÇÕES COMPLEMENTARES
INVARIANTS|INVARIANTES
BOUND|LIMITE
SCENARIOS|CENÁRIOS
PROPERTY RUNS|EXECUÇÕES DE TESTES DE PROPRIEDADES
PROPERTY SEED|SEMENTE DOS TESTES DE PROPRIEDADES
POSTGRES VERSION|VERSÃO DO POSTGRES
PROVIDER|PROVEDOR
CRASH|QUEDA
Durable fake provider; independent committed transaction|Provedor fictício durável; transação independente efetivada
Child process paused after provider commit, terminated by SIGKILL; parent observes process exit before recovery. Generated tests inject exceptions at the same boundary.|Processo filho pausado após o commit do provedor, encerrado por SIGKILL; o processo pai observa o encerramento antes da recuperação. Os testes gerados injetam exceções nessa mesma fronteira.
PENDING|PENDENTE
READY|PRONTO
IN FLIGHT|EM EXECUÇÃO
COMPLETED|CONCLUÍDO
UNKNOWN|DESCONHECIDO
pending|pendente
ready|pronto
running|em execução
completed|concluído
unknown|desconhecido
`.trim().split('\n').map(line => line.split('|')));
