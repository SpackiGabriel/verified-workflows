# Problems Worth Thinking About — editorial and UI standard

Apply this contract independently to Once, Maybe., Strata, Unfold and subsequent studies. Do not merge their repositories or require a shared runtime to view them.

## First screen

- A concrete engineering problem in plain language, author attribution, an observable demonstration, a compact result or contribution, and a GitHub link. Never hide essential information behind an animation or a required reading sequence.
- A 30-second recruiter path; optional engineering detail and reproducibility path. Meaningful motion, accessible controls, reduced-motion support and mobile testing. No forced audio or scroll hijacking.
- First-class English and Brazilian Portuguese, including dynamic state, navigation, accessibility and error messages. Raw evidence/code stays unchanged and is labeled with its original language.
- Real light and dark designs, not an invert filter. Explicit URL choice (`theme=light|dark`, `lang=en|pt-BR`) takes precedence over saved choice then OS/browser preference. Preserve other query params and anchors. Use semantic color tokens, accessible contrast and visible focus.

## Why I built this / Por que fiz isso?

Place immediately after the demo/results rather than hiding it at the end. Lead with an engineering question drawn from actual experience, give two or three concrete examples of related professional work, explain the author's contribution accurately, link the employer's official public case studies, then connect the relevant personal product where useful. End with what the independent experiment explores and what the reader can inspect. Use first person, specific verbs and short paragraphs, not a skills inventory or grand claims.

The public employer case studies substantiate the projects and team delivery, not individual attribution or claims that a particular protocol was used there. Do not claim a client suffered the fictional failure. Soleira may be named and linked with its public product description only. No private source, actual incidents, internal decisions, metrics, infrastructure, client names withheld by NDA, or customer data. Do not imply a production guarantee or active customer deployments. The user's account of their own contributions is separate from the public sources.

## Evidence and related studies

Distinguish measured results from model assumptions, hypotheses, and production claims. Link source, tests, original data and reproduction instructions. Cite real links only; for unpublished Strata and Unfold show no dead links or fake availability. Add cross-links to the other studies when verified published. Preserve this standard in each repository and the future central portfolio.

## Once, Maybe. content sources

- CodeLeap, SBU: https://codeleap.co.uk/portfolio/sales-cycle-automation-energy/ — CRM synchronization, expiry triggers, pricing, communications, background jobs.
- CodeLeap, Events group sales automation: https://codeleap.co.uk/portfolio/crm-sales-automation-events/ — anonymized client, signed-contract workflow, Pipedrive, SmartDocs, Xero and invoice creation. Respect anonymization.
- Soleira: https://soleira.app/ — public product positioning and financial closing capabilities, not evidence of customer adoption or reliability guarantees.

## Integration contract

The Once, Maybe. editorial worktree provides `site/case-study-context.js` and `.css`. Load the CSS after the main story stylesheet, and add a module script to `index.html`. The component mounts after `.proof` and updates on changes to `html.lang`. It uses the existing semantic color variables and preserves URL parameters in its internal evidence link. Localize future study-specific copy in its own content object; do not copy the Once, Maybe. project claims into another study without checking relevance. Integration must validate both themes/languages at desktop and mobile sizes; include no-JS readability in the final integrated version if feasible.
