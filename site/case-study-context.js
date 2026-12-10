// Shared editorial pattern: personal experience, public sources, independent experiment.
// Locale is owned by the page's i18n layer. No separate language preference or state.
const content = {
  en: {
    heading: 'Why I built this',
    lead: 'A workflow can succeed in every individual service and still fail as a system.',
    intro: 'At CodeLeap, I worked on automations that had to coordinate decisions and actions across independent systems. The same engineering question kept coming back: how do you make a business operation reliable when its individual steps can run separately?',
    projects: [
      {kind:'CodeLeap · Energy',name:'SBU',description:'I worked on the automation of the energy sales cycle: background jobs, Salesforce synchronization, pricing calculations and AI-assisted communications. It is a practical example of coordinating deterministic decisions with external actions.',link:'Public case study',url:'https://codeleap.co.uk/portfolio/sales-cycle-automation-energy/'},
      {kind:'CodeLeap · Events',name:'From signed contract to invoice',description:'I worked on integrating Pipedrive, SmartDocs and Xero. A signed agreement could trigger CRM updates, deal splitting and invoice creation across systems. The challenge was not just connecting APIs, but keeping the business operation coherent across them.',link:'Public case study',url:'https://codeleap.co.uk/portfolio/crm-sales-automation-events/'},
      {kind:'Personal project · Proptech',name:'Soleira',description:'I brought that interest in reliable workflows to my own product, which helps real estate agencies close the rental accounting cycle, from collection and reconciliation to owner payouts. It gave me another reason to investigate how financial operations should behave under failure.',link:'Product website',url:'https://soleira.app/'}
    ],
    conclusion:'Once, Maybe. is my attempt to make that engineering problem observable. Rather than just describe a pattern, I built an independent, reproducible experiment: model the failure, force it to happen, test a corrected protocol, and show what the evidence actually establishes.',
    note:'The linked CodeLeap case studies describe team deliveries. This independent experiment is fictional, not an incident report, and uses no client or Soleira code or data.',
    more:'Explore the evidence'
  },
  'pt-BR': {
    heading:'Por que fiz isso?',
    lead:'Um fluxo pode funcionar em cada serviço isoladamente e ainda assim falhar como sistema.',
    intro:'Na CodeLeap, trabalhei em automações que precisavam coordenar decisões e ações entre sistemas independentes. A mesma questão de engenharia voltava a aparecer: como garantir a confiabilidade de uma operação de negócio quando suas etapas podem acontecer separadamente?',
    projects:[
      {kind:'CodeLeap · Energia',name:'SBU',description:'Trabalhei na automação do ciclo comercial de energia: tarefas em segundo plano, sincronização com Salesforce, cálculo de tarifas e comunicação assistida por IA. Um exemplo prático de como coordenar decisões determinísticas com ações em sistemas externos.',link:'Estudo de caso oficial',url:'https://codeleap.co.uk/portfolio/sales-cycle-automation-energy/'},
      {kind:'CodeLeap · Eventos',name:'Do contrato assinado à fatura',description:'Trabalhei na integração entre Pipedrive, SmartDocs e Xero. A assinatura de um contrato podia disparar atualizações no CRM, divisão de negócios e emissão de faturas. O desafio não era apenas conectar APIs, mas manter a operação coerente entre elas.',link:'Estudo de caso oficial',url:'https://codeleap.co.uk/portfolio/crm-sales-automation-events/'},
      {kind:'Projeto próprio · Proptech',name:'Soleira',description:'Levei esse interesse por fluxos confiáveis ao meu próprio produto, que ajuda imobiliárias no fechamento financeiro dos aluguéis, da cobrança e conciliação ao repasse aos proprietários. Mais um motivo para investigar como operações financeiras devem se comportar diante de falhas.',link:'Conhecer o produto',url:'https://soleira.app/'}
    ],
    conclusion:'Once, Maybe. é minha forma de tornar esse problema de engenharia observável. Em vez de apenas descrever um padrão, construí um experimento independente e reproduzível: modelar a falha, provocar sua ocorrência, testar um protocolo corrigido e mostrar o que as evidências realmente sustentam.',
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
    for(const project of copy.projects){
      const item = element('li','case-context-project');
      const link = element('a','case-context-link',project.link+' ↗');
      link.href=project.url;
      link.setAttribute('aria-label',`${project.link}: ${project.name}`);
      item.append(element('p','case-context-kind',project.kind),element('h3','',project.name),element('p','',project.description),link);
      projects.append(item);
    }
    const ending=element('div','case-context-ending');
    const link=element('a','case-context-link',copy.more+' →');
    const target=new URL('investigation.html',location.href);
    target.search=location.search;target.hash='evidence';
    link.href=target.href;
    ending.append(element('p','case-context-conclusion',copy.conclusion),element('p','case-context-note',copy.note),link);
    section.replaceChildren(header,projects,ending);
    if(focusedHref) Array.from(section.querySelectorAll('a')).find(a=>a.getAttribute('href')===focusedHref)?.focus({preventScroll:true});
  }
  render();
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
