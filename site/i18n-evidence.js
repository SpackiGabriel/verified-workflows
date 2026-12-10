// These mappings affect rendered labels only. Never write them into generated evidence.
export const evidenceCopy = Object.fromEntries(`
Initial|Estado inicial
Record intent and confirm|Registrar intenção e confirmar
Claim execution|Reservar execução
Send transfer request|Enviar requisição de transferência
Apply external transfer|Efetivar transferência externa
Receive provider confirmation|Receber confirmação do provedor
Commit unique ledger entry and completion atomically|Efetivar lançamento único no razão e conclusão atomicamente
Completed intent cannot be claimed again|Uma intenção concluída não pode ser reservada novamente
Crash after provider acceptance before local commit|Queda após aceitação pelo provedor e antes do commit local
Duplicate confirmation returns existing intent|Confirmação duplicada retorna a intenção existente
Response lost after provider acceptance|Resposta perdida após aceitação pelo provedor
Retry same durable key|Tentar novamente com a mesma chave durável
Retry with a new key|Tentar novamente com uma nova chave
Return existing transfer for key|Retornar transferência existente para a chave
Append ledger entry and mark intent completed|Adicionar lançamento ao razão e marcar intenção como concluída
API commits intent and outbox together; no provider call|API efetiva intenção e outbox juntas; sem chamada ao provedor
API inserts ledger and marks completed|API insere lançamento no razão e marca como concluído
API persists stable intent and outbox|API persiste intenção estável e outbox
API reads pending and decides to execute|API lê estado pendente e decide executar
API transfer commits at provider|Transferência da API é efetivada no provedor
Both executions finish|Ambas as execuções terminam
Both workers finish|Ambos os workers terminam
Child worker claims durable intent|Worker filho reserva a intenção durável
Child worker pauses after provider transaction commits|Worker filho pausa após o commit da transação do provedor
Child worker reads pending job|Worker filho lê tarefa pendente
Duplicate confirmation does not create another outbox row|Confirmação duplicada não cria outro registro de outbox
First worker atomically claims the outbox row|Primeiro worker reserva atomicamente o registro de outbox
Job awaits confirmation|Tarefa aguarda confirmação
Job awaits execution|Tarefa aguarda execução
Job is eligible for confirmation and background execution|Tarefa está elegível para confirmação e execução em segundo plano
Ledger, completion and outbox commit atomically|Razão, conclusão e outbox são efetivados atomicamente
Parent observes child exit from SIGKILL before local completion|Processo pai observa encerramento do filho por SIGKILL antes da conclusão local
Provider commits a second transfer for a new key|Provedor efetiva segunda transferência para uma nova chave
Provider commits the transfer using the stored key|Provedor efetiva transferência usando a chave armazenada
Provider response lost; caller has no result|Resposta do provedor perdida; chamador não tem resultado
Provider returns the original transfer for the same key|Provedor retorna a transferência original para a mesma chave
Recovery finishes|Recuperação termina
Recovery requeues existing intent with its original key|Recuperação recoloca a intenção existente na fila com sua chave original
Recovery sees pending job without a durable request key|Recuperação encontra tarefa pendente sem chave durável de requisição
Retry claims the same durable intent|Nova tentativa reserva a mesma intenção durável
Retry starts a fresh request|Nova tentativa inicia uma nova requisição
Second worker cannot claim the running row|Segundo worker não consegue reservar o registro em execução
Worker also reads pending before API completes|Worker também lê estado pendente antes da conclusão da API
Worker claims durable intent|Worker reserva intenção durável
Worker inserts a second ledger entry|Worker insere segundo lançamento no razão
Worker reads pending job|Worker lê tarefa pendente
Worker sends a second transfer using a different key|Worker envia segunda transferência usando chave diferente
Worker writes ledger and marks completed|Worker registra lançamento no razão e marca como concluído
Safety holds; recovery witness reaches completion|Segurança válida; testemunho de recuperação alcança a conclusão
SingleEffect violated|SingleEffect violado
SingleLedger violated independently|SingleLedger violado de forma independente
One transfer and one ledger entry|Uma transferência e um lançamento no razão
Original transfer recovered; one ledger entry|Transferência original recuperada; um lançamento no razão
Two transfers and two ledger entries|Duas transferências e dois lançamentos no razão
Two transfers, one ledger entry|Duas transferências, um lançamento no razão
All reachable states satisfy Safety|Todos os estados alcançáveis satisfazem Safety
`.trim().split('\n').map(line => line.split('|')));
