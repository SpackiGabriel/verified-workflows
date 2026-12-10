// Shared editorial pattern: personal experience, public sources, independent experiment.
// Locale is owned by the page's i18n layer. No separate language preference or state.
import { syncLinks } from './i18n.js';
const content = {
  en: {
    heading: 'Why I built this',
    lead: 'The hard part is what happens between systems.',
    intro: 'Building business workflows at CodeLeap and in my own product taught me to look beyond a successful API call. Different systems must agree on the outcome of the same operation, even when they work independently.',
    projects: [
      {kind:'CodeLeap / Energy',name:'SBU',flow:['Salesforce','Pricing','Sales automation'],description:'I worked on automating the energy sales cycle: CRM synchronization, background jobs, tariff calculations and AI-assisted communications.',link:'Public case study',url:'https://codeleap.co.uk/portfolio/sales-cycle-automation-energy/'},
      {kind:'CodeLeap / Events',name:'From signed contract to invoice',flow:['SmartDocs','Pipedrive','Xero'],description:'I worked on a signed-contract workflow that connects CRM updates, deal splitting and invoice creation across three systems.',link:'Public case study',url:'https://codeleap.co.uk/portfolio/crm-sales-automation-events/'},
      {kind:'Personal project / Proptech',name:'Soleira',flow:['Collection','Reconciliation','Owner payouts'],description:'My product brings the same engineering questions into real estate finance, coordinating rental collection, reconciliation and payouts.',link:'Product website',url:'https://soleira.app/'}
    ],
    conclusion:'For Once, Maybe., I took that question out of the application and into a controlled experiment. I modeled the failure, reproduced it in PostgreSQL, tested a corrected protocol and made the evidence explorable.',
    note:'The linked CodeLeap case studies describe team deliveries. This independent experiment is fictional, not an incident report, and uses no client or Soleira code or data.',
    more:'Explore the evidence'
  },
  'pt-BR': {
    heading:'Por que fiz isso?',
    lead:'O difícil é o que acontece entre os sistemas.',
    intro:'Construir fluxos de negócio na CodeLeap e no meu próprio produto me ensinou a olhar além de uma chamada de API bem-sucedida. Sistemas diferentes precisam concordar sobre o resultado de uma operação, mesmo quando trabalham de forma independente.',
    projects:[
      {kind:'CodeLeap / Energia',name:'SBU',flow:['Salesforce','Tarifas','Automação comercial'],description:'Trabalhei na automação do ciclo comercial de energia: sincronização com CRM, tarefas em segundo plano, cálculo de tarifas e comunicação assistida por IA.',link:'Estudo de caso oficial',url:'https://codeleap.co.uk/portfolio/sales-cycle-automation-energy/'},
      {kind:'CodeLeap / Eventos',name:'Do contrato assinado à fatura',flow:['SmartDocs','Pipedrive','Xero'],description:'Trabalhei em um fluxo de contratos assinados que conecta atualizações do CRM, divisão de negócios e emissão de faturas entre três sistemas.',link:'Estudo de caso oficial',url:'https://codeleap.co.uk/portfolio/crm-sales-automation-events/'},
      {kind:'Projeto próprio / Proptech',name:'Soleira',flow:['Cobrança','Conciliação','Repasses'],description:'Meu produto leva as mesmas questões de engenharia ao financeiro imobiliário, coordenando cobranças de aluguel, conciliação e repasses.',link:'Conhecer o produto',url:'https://soleira.app/'}
    ],
    conclusion:'No Once, Maybe., levei essa questão para fora da aplicação e para dentro de um experimento controlado. Modelei a falha, reproduzi no PostgreSQL, testei um protocolo corrigido e transformei as evidências em uma experiência explorável.',
    note:'Os estudos de caso da CodeLeap descrevem entregas em equipe. Este experimento independente é fictício, não um relato de incidente, e não utiliza código ou dados de clientes ou do Soleira.',
    more:'Explorar as evidências'
  }
};

const element = (tag, className, value) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value) node.textContent = value;
  return node;
};

function mount() {
  const anchor = document.querySelector('.proof');
  if (!anchor) return;
  const section = document.getElementById('why-built-this') || element('section','case-context');
  section.id = 'why-built-this';
  section.setAttribute('aria-labelledby','why-built-this-title');
  if (!section.isConnected) anchor.after(section);
  function render() {
    const lang = document.documentElement.lang.toLowerCase().startsWith('pt') ? 'pt-BR' : 'en';
    const copy = content[lang];
    const focusedHref = section.contains(document.activeElement) && document.activeElement.getAttribute('href');
    const header = element('div','case-context-heading');
    const heading = element('h2','',copy.heading);
    heading.id = 'why-built-this-title';
    header.append(heading,element('p','case-context-lead',copy.lead),element('p','case-context-intro',copy.intro));
    const projects = element('ol','case-context-projects');
    projects.setAttribute('role','list');
    for(const project of copy.projects){
      const item = element('li','case-context-project');
      const link = element('a','case-context-link',project.link+' ↗');
      link.href=project.url;
      link.setAttribute('aria-label',`${project.link}: ${project.name}`);
      const identity=element('div','case-context-identity');
      identity.append(element('p','case-context-kind',project.kind),element('h3','',project.name));
      const details=element('div','case-context-details');
      // These are concept summaries, not a claimed execution order or architecture.
      const flow=element('div','case-context-flow');
      flow.setAttribute('aria-hidden','true');
      for(const label of project.flow)flow.append(element('span','case-context-flow-node',label));
      details.append(flow,element('p','',project.description));
      item.append(identity,details,link);
      projects.append(item);
    }
    const ending=element('div','case-context-ending');
    const link=element('a','case-context-link',copy.more+' →');
    link.href='investigation.html#evidence';
    ending.append(element('p','case-context-conclusion',copy.conclusion),element('p','case-context-note',copy.note),link);
    section.replaceChildren(header,projects,ending);
    syncLinks(section);
    if(focusedHref) Array.from(section.querySelectorAll('a')).find(a=>a.getAttribute('href')===focusedHref)?.focus({preventScroll:true});
  }
  render();
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
