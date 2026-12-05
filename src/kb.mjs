import { site, projects, offers, categories, sntryEngine, process as steps, faq, about, capabilities } from './data.mjs';
import fs from 'fs';
const price = site.prices?.default || 'Fixed quote after a scoping call';
let t = `ANDREW GARRETSON — PORTFOLIO KNOWLEDGE BASE\n\n${about.body.join(' ')}\nHe designs and builds installable web apps that work like native on any phone, AI and voice assistants, games and blockchain products, from first call to a live link. ${site.availability}. GitHub: ${site.github}.\n\nOnly facts in this document are true. Do not invent clients, users, revenue, prices, testimonials or metrics. Prices are not public: "${price}".\n\nCAPABILITY GROUPS\n` + categories.map(c => `- ${c.label}: ${c.blurb}`).join('\n') + `\n\nPROJECTS (${projects.length})\n`;
for (const p of projects) {
  t += `\n## ${p.name}\nWhat it is: ${p.what}\nWho it's for: ${p.who}\nStatus: ${p.status.label}\nWhen: ${p.when}\nLive link: ${p.live}\n${p.x ? `X account: @${p.x}\n` : ''}${p.repo ? `Code: ${p.repo}\n` : `Code: ${p.repoNote}\n`}Andrew's role: ${p.role}\nChallenge: ${p.problem}\nApproach: ${p.approach}\nArchitecture: ${p.arch.map(([a, b]) => `${a} (${b.join(', ')})`).join(' -> ')}\nWhat Andrew built:\n${p.built.map(b => '- ' + b).join('\n')}\nKey decisions:\n${p.decisions.map(([a, b]) => `- ${a}: ${b}`).join('\n')}\nWhy it is impressive: ${p.standout.map(([a, b]) => `${a}: ${b}`).join(' ')}\nResults: ${p.outcome.join('; ')}${p.recognition ? `\nRecognition: ${p.recognition.lead} ${p.recognition.attr} wrote: \"${p.recognition.quote}\" Source: ${p.recognition.href}. Shared by ${p.recognition.shared} (${p.recognition.sharedHref}). ${p.recognition.note}` : ''}\nWhat's next: ${p.next}\nStack: ${p.stack.join(', ')}\n`;
  if (p.slug === 'sntry') t += `The engine (repo apex.fun, same product): ${sntryEngine.intro}\n${sntryEngine.built.map(b => '- ' + b).join('\n')}\n`;
}
t += `\nWHAT ANDREW CAN BUILD FOR YOU\n` + capabilities.map(c => `- ${c.title}: ${c.body} (proven on ${c.proof.map(sl => projects.find(p => p.slug === sl).name).join(', ')})`).join('\n');
t += `\n\nHOW WORKING WITH ANDREW WORKS\n` + steps.map(([a, b], i) => `${i + 1}. ${a}: ${b}`).join('\n');
t += `\n\nOFFERS (${price})\n` + offers.map(o => `- ${o.name}: ${o.pitch} Includes: ${o.outcomes.join('; ')}. ${o.proof}`).join('\n');
t += `\n\nFAQ\n` + faq.map(([q, a]) => `Q: ${q}\nA: ${a}`).join('\n');
t += `\n\nHOW TO HIRE ANDREW: Point visitors to the "Start a project" page (bigbenny1231.github.io/portfolio/contact/, also the button in the top menu on every page); it opens a prefilled message. Ask them to describe the idea, deadline and budget range.\n`;
fs.writeFileSync('research/kb.txt', t); console.log(t.length);
