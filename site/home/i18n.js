// Home page language layer. Same contract as the investigation page: ?lang=en|pt-BR wins, then the stored
// choice (key once-maybe.lang), then navigator.language. All authored copy lives here (EN and PT-BR).
// Evidence strings (recorded action text, request keys, file names) are never authored here.
const supported = new Set(['en', 'pt-BR']);
const storageKey = 'once-maybe.lang';
const root = document.documentElement;

function preferred() {
  const explicit = new URL(location.href).searchParams.get('lang');
  if (supported.has(explicit)) return explicit;
  try { const saved = localStorage.getItem(storageKey); if (supported.has(saved)) return saved; } catch { /* storage can be unavailable */ }
  return /^pt(?:-|$)/i.test(navigator.language || '') ? 'pt-BR' : 'en';
}
export let LANG = preferred();
export const isPt = () => LANG === 'pt-BR';

export const DICT = {
  en: {
    'doc.title': 'Once, Maybe. Two books that disagree',
    'doc.desc': 'One intention to pay. A recorded race, a lost answer and a killed worker each ended with two transfers. Observed on PostgreSQL, checked in TLA+, with the evidence one click away.',
    'skip': 'Skip to the story',
    'nav.aria': 'Site', 'nav.menu': 'Menu', 'nav.menu.aria': 'Open the site menu',
    'nav.investigation': 'Investigation', 'nav.evidence': 'Evidence',
    'lang.aria': 'Language',
    'theme.to.light': 'Light', 'theme.to.dark': 'Dark',
    'theme.aria.light': 'Switch to light theme', 'theme.aria.dark': 'Switch to dark theme',

    'hero.h1': 'Once, Maybe. One {a} payment.',
    'hero.lede': 'One intention: pay {a}, once.',
    'hero.sub': 'Three recorded ways it happened twice, and the one change that stops it.',
    'hero.cta': 'Watch it happen',
    'hero.door': 'Technical investigation',
    'hero.ns': 'This piece replays recorded traces and needs JavaScript. The raw evidence and the technical investigation are linked below.',
    'hero.fact': '{n} of {m} recorded unsafe runs ended with {a} at the provider.',

    'step.aria': 'Step', 'step.of': 'step {k} of {n}',
    'step.val': 'Step {k} of {n}: {a}',
    'book.prov': 'provider’s book', 'book.led': 'our book',
    'prov.obs': 'Observed SQL trace, PostgreSQL {pg}. Order is recorded; spacing is drawn.',
    'actor.Database': 'Database', 'actor.API': 'API', 'actor.Worker': 'Worker', 'actor.Provider': 'Provider', 'actor.Recovery': 'Recovery',
    'misreg': 'The offset is seeded from the two request keys. Offset and spacing are drawn; keys and order are recorded.',

    'race.h': 'Two readers. One stale word.',
    'race.api': 'API reads: pending', 'race.worker': 'worker reads: pending', 'race.workerStale': 'worker still believes: pending',
    'race.beats': [
      'A job waits. One intention: pay {a}.',
      'The API reads “pending” and decides it may act. Nothing is written down.',
      'The worker reads the same word. No row changed; the race lives in this gap.',
      'The provider commits the first transfer.',
      'Our book catches up. One entry, completed. Everything agrees, for now.',
      'The worker still believes the job is pending.',
      'A new random key, so to the provider a new payment. Our book then writes the second entry.',
      'Both finish. {p} left the provider; {l} is booked. Neither is the {a} we meant.'],
    'strike.send': 'Let the worker send',
    'strike.live': 'The worker sent a second transfer under a different key. The provider now holds {p}. Our book holds {l}.',
    'strike.k1': 'first key', 'strike.k2': 'second key',

    'lost.h': 'The answer never came.',
    'lost.mem': 'the caller',
    'lost.silence': 'silence',
    'lost.beat': 'The provider committed {a} and the response was lost. Recovery finds a pending job and no stored key, so it cannot ask whether the first word landed.',
    'lost.then': 'It retries under a fresh key. A second {a}. Our book has written nothing yet.',

    'crash.h': 'The only witness is dead.',
    'crash.mem': 'its memory', 'crash.kill': 'SIGKILL', 'crash.silence': 'silence',
    'crash.unbooked': '{a} no one wrote down', 'crash.unbookedS': '{a} unbooked',
    'crash.beats': [
      'A job waits.',
      'A child process reads “pending” and prepares to send.',
      'The provider commits {a}. The child pauses before writing anything locally.',
      'SIGKILL. The only process that knew the key dies with its memory. No answer will ever come.',
      'Recovery finds a pending job and no stored key.',
      'It retries with a fresh request.',
      'The provider cannot tell it from a new payment. A second {a}.',
      'Our book writes one entry. It has never heard of the first.',
      'The provider holds {p}. We booked {l}. The silence was never filled.'],
    'gap.differ': 'the books differ by {d}',

    'fix.h': 'Give the word a name.',
    'fix.capOff': 'One intention. Two transfers.',
    'fix.capOn': 'One intention. One transfer.',
    'fix.subOff': 'The retry carries a fresh random key. To the provider it is a new payment.',
    'fix.subOn': 'The key was already in our book when the process died. The retry carries it and the provider returns the original transfer, given a provider that deduplicates by key.',
    'fix.hintOff': 'Insert the key', 'fix.hintOn': 'Remove the key',
    'fix.stateOff': 'key out', 'fix.stateOn': 'key in',
    'fix.aria': 'Stored idempotency key. Switch: on means the retry carries the original key.',
    'fix.live.on': 'Key on. The retry carries the stored key and the provider returns the original transfer. Provider {p}, our book {l}.',
    'fix.live.off': 'Key removed. The retry carries a fresh key and a second transfer forms. Provider {p}, our book {l}.',
    'fix.dead': 'SIGKILL',
    'fix.drag': 'Drag, press, or use Space.',
    'fix.ev': 'Observed SQL trace, crash scenario, {proto} protocol, step {k} of {n}.',
    'fix.proto.vulnerable': 'vulnerable', 'fix.proto.corrected': 'corrected',

    'fin.h': 'Bounded, on purpose.',
    'fin.l1': 'distinct states, checked exhaustively.',
    'fin.l1s': 'The corrected protocol, searched to exhaustion in each scenario; none violates safety. Inside the bounds: {i} intent, {e} executors, {a} attempts each, {f} fault.',
    'fin.sc.race': 'race', 'fin.sc.lost-response': 'lost response', 'fin.sc.crash': 'SIGKILL',
    'fin.l2a': 'generated schedules.', 'fin.l2b': 'seed {s}',
    'fin.l2s': 'Numbers only: the evidence keeps no per-step trace for them. They inject exceptions; only the targeted tests use a real SIGKILL.',
    'fin.not1': 'Not exactly-once.', 'fin.not1s': 'One effect depends on a provider that deduplicates by key, binds the payload and keeps the record.',
    'fin.not2': 'Not liveness.', 'fin.not2s': 'A completing path exists. That it always happens was not checked.',
    'fin.not3': 'Not refinement.', 'fin.not3s': 'The model and the database experiment are separate artifacts.',
    'fin.not4': 'No real money.', 'fin.not4s': 'A fictitious provider and a local PostgreSQL.',
    'fin.prov.h': 'Where each claim comes from',
    'fin.p.obs': 'Observed SQL', 'fin.p.obs.s': '{n} runs on a real PostgreSQL. What this page replays.',
    'fin.p.ce': 'Counterexample', 'fin.p.ce.s': '{n} traces found by the model checker. Abstract; they stop at the violation.',
    'fin.p.wit': 'Witness', 'fin.p.wit.s': '{n} traces showing recovery is reachable. Exit code 12 because the property was negated on purpose.',
    'fin.p.safe': 'Bounded safety', 'fin.p.safe.s': '{n} exhaustive searches. No trace is stored, only the result.',
    'fin.p.gen': 'Generated schedules', 'fin.p.gen.s': 'Property tests. Counts and seed only.',
    'fin.raw': 'Raw evidence',
    'fin.door': 'Open the technical investigation', 'fin.repo': 'Repository',
    'fin.doors': 'Next',
    'fin.verify': 'Verified bytes',
    'fin.order': 'Order is real. Spacing is not. No timestamps were recorded. This shows the failure is possible, not how often.',
    'foot': 'A fictional payment, investigated by Gabriel Spacki.',
    'err.data': 'The evidence could not be loaded. Missing evidence is not a passing result.'
  },
  'pt-BR': {
    'doc.title': 'Once, Maybe. Dois livros que discordam',
    'doc.desc': 'Uma intenção de pagar. Uma corrida registrada, uma resposta perdida e um worker morto terminaram, cada um, com duas transferências. Observado no PostgreSQL, verificado em TLA+, com a evidência a um clique.',
    'skip': 'Ir para a história',
    'nav.aria': 'Site', 'nav.menu': 'Menu', 'nav.menu.aria': 'Abrir o menu do site',
    'nav.investigation': 'Investigação', 'nav.evidence': 'Evidências',
    'lang.aria': 'Idioma',
    'theme.to.light': 'Claro', 'theme.to.dark': 'Escuro',
    'theme.aria.light': 'Alternar para o tema claro', 'theme.aria.dark': 'Alternar para o tema escuro',

    'hero.h1': 'Once, Maybe. Um pagamento de {a}.',
    'hero.lede': 'Uma intenção: pagar {a}, uma vez.',
    'hero.sub': 'Três formas registradas de acontecer duas vezes, e a mudança que impede.',
    'hero.cta': 'Ver acontecer',
    'hero.door': 'Investigação técnica',
    'hero.ns': 'Esta peça reproduz traces registrados e precisa de JavaScript. A evidência bruta e a investigação técnica estão linkadas abaixo.',
    'hero.fact': '{n} de {m} execuções inseguras registradas terminaram com {a} no provedor.',

    'step.aria': 'Passo', 'step.of': 'passo {k} de {n}',
    'step.val': 'Passo {k} de {n}: {a}',
    'book.prov': 'livro do provedor', 'book.led': 'nosso livro',
    'prov.obs': 'Trace SQL observado, PostgreSQL {pg}. A ordem é registrada; o espaçamento é desenhado.',
    'actor.Database': 'Banco', 'actor.API': 'API', 'actor.Worker': 'Worker', 'actor.Provider': 'Provedor', 'actor.Recovery': 'Recuperação',
    'misreg': 'O deslocamento vem das duas chaves de requisição. Deslocamento e espaçamento são desenhados; chaves e ordem são registradas.',

    'race.h': 'Dois leitores. Uma palavra velha.',
    'race.api': 'API lê: pendente', 'race.worker': 'worker lê: pendente', 'race.workerStale': 'worker ainda acredita: pendente',
    'race.beats': [
      'Um job espera. Uma intenção: pagar {a}.',
      'A API lê “pendente” e decide que pode agir. Nada é anotado.',
      'O worker lê a mesma palavra. Nenhuma linha mudou; a corrida mora neste intervalo.',
      'O provedor confirma a primeira transferência.',
      'Nosso livro alcança. Uma entrada, concluído. Tudo concorda, por enquanto.',
      'O worker ainda acredita que o job está pendente.',
      'Uma chave aleatória nova; para o provedor, um pagamento novo. Nosso livro então grava a segunda entrada.',
      'Os dois terminam. {p} saíram do provedor; {l} estão lançados. Nenhum é os {a} que queríamos.'],
    'strike.send': 'Deixar o worker enviar',
    'strike.live': 'O worker enviou uma segunda transferência com outra chave. O provedor agora tem {p}. Nosso livro tem {l}.',
    'strike.k1': 'primeira chave', 'strike.k2': 'segunda chave',

    'lost.h': 'A resposta nunca veio.',
    'lost.mem': 'quem chamou',
    'lost.silence': 'silêncio',
    'lost.beat': 'O provedor confirmou {a} e a resposta se perdeu. A recuperação vê um job pendente e nenhuma chave guardada; não consegue perguntar se a primeira palavra chegou.',
    'lost.then': 'Tenta de novo com uma chave nova. Mais {a}. Nosso livro ainda não gravou nada.',

    'crash.h': 'A única testemunha está morta.',
    'crash.mem': 'sua memória', 'crash.kill': 'SIGKILL', 'crash.silence': 'silêncio',
    'crash.unbooked': '{a} que ninguém anotou', 'crash.unbookedS': 'não lançado',
    'crash.beats': [
      'Um job espera.',
      'Um processo filho lê “pendente” e se prepara para enviar.',
      'O provedor confirma {a}. O filho pausa antes de gravar qualquer coisa localmente.',
      'SIGKILL. O único processo que conhecia a chave morre com sua memória. Nenhuma resposta virá.',
      'A recuperação vê um job pendente e nenhuma chave guardada.',
      'Tenta de novo com uma requisição nova.',
      'O provedor não a distingue de um pagamento novo. Mais {a}.',
      'Nosso livro grava uma entrada. Nunca soube da primeira.',
      'O provedor tem {p}. Lançamos {l}. O silêncio nunca foi preenchido.'],
    'gap.differ': 'os livros diferem em {d}',

    'fix.h': 'Dê um nome à palavra.',
    'fix.capOff': 'Uma intenção. Duas transferências.',
    'fix.capOn': 'Uma intenção. Uma transferência.',
    'fix.subOff': 'A nova tentativa leva uma chave aleatória nova. Para o provedor, é um pagamento novo.',
    'fix.subOn': 'A chave já estava no nosso livro quando o processo morreu. A nova tentativa a leva e o provedor devolve a transferência original, dado um provedor que deduplica por chave.',
    'fix.hintOff': 'Insira a chave', 'fix.hintOn': 'Retire a chave',
    'fix.stateOff': 'chave fora', 'fix.stateOn': 'chave dentro',
    'fix.aria': 'Chave de idempotência guardada. Interruptor: ligado significa que a nova tentativa leva a chave original.',
    'fix.live.on': 'Chave ligada. A nova tentativa leva a chave guardada e o provedor devolve a transferência original. Provedor {p}, nosso livro {l}.',
    'fix.live.off': 'Chave removida. A nova tentativa leva uma chave nova e uma segunda transferência se forma. Provedor {p}, nosso livro {l}.',
    'fix.dead': 'SIGKILL',
    'fix.drag': 'Arraste, pressione ou use Espaço.',
    'fix.ev': 'Trace SQL observado, cenário de falha de processo, protocolo {proto}, passo {k} de {n}.',
    'fix.proto.vulnerable': 'vulnerável', 'fix.proto.corrected': 'corrigido',

    'fin.h': 'Limitado, de propósito.',
    'fin.l1': 'estados distintos, verificados exaustivamente.',
    'fin.l1s': 'O protocolo corrigido, pesquisado até o fim em cada cenário; nenhum viola a segurança. Dentro dos limites: {i} intenção, {e} executores, {a} tentativas cada, {f} falha.',
    'fin.sc.race': 'corrida', 'fin.sc.lost-response': 'resposta perdida', 'fin.sc.crash': 'SIGKILL',
    'fin.l2a': 'agendas geradas.', 'fin.l2b': 'semente {s}',
    'fin.l2s': 'Só números: a evidência não guarda trace por passo. Elas injetam exceções; só os testes direcionados usam SIGKILL real.',
    'fin.not1': 'Não é exactly-once.', 'fin.not1s': 'Um único efeito depende de um provedor que deduplica por chave, vincula o payload e guarda o registro.',
    'fin.not2': 'Não é liveness.', 'fin.not2s': 'Existe um caminho que conclui. Que sempre aconteça não foi verificado.',
    'fin.not3': 'Não é refinamento.', 'fin.not3s': 'O modelo e o experimento com banco são artefatos separados.',
    'fin.not4': 'Sem dinheiro real.', 'fin.not4s': 'Um provedor fictício e um PostgreSQL local.',
    'fin.prov.h': 'De onde vem cada afirmação',
    'fin.p.obs': 'SQL observado', 'fin.p.obs.s': '{n} execuções em um PostgreSQL real. O que esta página reproduz.',
    'fin.p.ce': 'Contraexemplo', 'fin.p.ce.s': '{n} traces achados pelo verificador de modelo. Abstratos; param na violação.',
    'fin.p.wit': 'Testemunho', 'fin.p.wit.s': '{n} traces mostrando que a recuperação é alcançável. Código de saída 12 porque a propriedade foi negada de propósito.',
    'fin.p.safe': 'Segurança limitada', 'fin.p.safe.s': '{n} buscas exaustivas. Nenhum trace é guardado, só o resultado.',
    'fin.p.gen': 'Agendas geradas', 'fin.p.gen.s': 'Testes de propriedade. Só contagem e semente.',
    'fin.raw': 'Evidência bruta',
    'fin.door': 'Abrir a investigação técnica', 'fin.repo': 'Repositório',
    'fin.doors': 'Próximo',
    'fin.verify': 'Bytes verificados',
    'fin.order': 'A ordem é real. O espaçamento não. Nenhum timestamp foi registrado. Isto mostra que a falha é possível, não com que frequência.',
    'foot': 'Um pagamento fictício, investigado por Gabriel Spacki.',
    'err.data': 'Não foi possível carregar a evidência. Evidência ausente não é um resultado aprovado.'
  }
};

export const t = (key, values) => {
  const s = DICT[LANG][key] ?? DICT.en[key] ?? key;
  return values && typeof s === 'string' ? s.replace(/\{(\w+)\}/g, (_, n) => values[n] ?? '') : s;
};

/* Same-origin links keep the current query (lang, theme, anything else) so the two pages feel like one site. */
const originals = new WeakMap();
export function syncLinks(scope = document) {
  for (const link of scope.querySelectorAll('a[href]')) {
    const original = originals.get(link) ?? link.getAttribute('href');
    originals.set(link, original);
    if (original.startsWith('#') || link.hasAttribute('download')) continue;
    const target = new URL(original, location.href);
    if (target.origin !== location.origin || !/^https?:$/.test(target.protocol)) continue;
    if (!/\.html$|\/$/.test(target.pathname)) continue; // evidence files are raw artifacts, not pages
    const overrides = new Set(target.searchParams.keys());
    for (const [k, v] of new URL(location.href).searchParams) if (!overrides.has(k)) target.searchParams.append(k, v);
    target.searchParams.set('lang', LANG);
    link.href = target.href;
  }
}

const listeners = [];
export const onLang = f => listeners.push(f);
export function setLang(next) {
  if (!supported.has(next) || next === LANG) return;
  LANG = next;
  try { localStorage.setItem(storageKey, next); } catch { /* ignore */ }
  const url = new URL(location.href); url.searchParams.set('lang', next);
  history.replaceState(history.state, '', url);
  root.lang = next;
  listeners.forEach(f => f());
}
addEventListener('popstate', () => { LANG = preferred(); root.lang = LANG; listeners.forEach(f => f()); });
