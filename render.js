// Turns content.json into the finished page. Used by build.mjs and by the editor (edit.html).
// Everything from content.json is escaped, so text can never become markup.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const web = s => /^https?:\/\//i.test(s ?? '') ? esc(s) : '';
const list = a => Array.isArray(a) ? a : [];
const svg = (icon, cls = 'ic') => /^[a-z0-9]+$/.test(icon ?? '') ? `<svg class="${cls}" aria-hidden="true"><use href="#i-${icon}"/></svg>` : '';
const keep = s => esc(s).replace(/\b\d+-[a-z]+/gi, '<span class="whitespace-nowrap">$&</span>');

// Python and Node.js get their own colour wherever they appear as a skill or a tag.
const STAR = { 'python': ['python', 'python'], 'node.js': ['node', 'node'] };
const star = label => STAR[String(label).trim().toLowerCase()];

const badge = (x, plain) => {
  const s = star(x.label);
  return `<li class="badge${s ? ` is-${s[0]}` : ''}${plain ? ' badge-plain' : ''}">${svg(x.icon)}${esc(x.label)}</li>`;
};
const tag = t => {
  const s = star(t);
  return `<li class="tag${s ? ` is-${s[0]}` : ''}">${s ? svg(s[1]) : ''}${esc(t)}</li>`;
};

const photo = c => c.photo
  ? `<img src="${esc(c.photo)}" alt="${esc(c.name)}" width="640" height="640" class="photo mb-6 size-28 rounded-[28px] object-cover sm:size-32">` : '';

const name = c => esc(c.name).split(/\s+/).map(w => `<span class="block">${w}</span>`).join(' ');

const steps = a => list(a.steps).map((s, i) => `
          <li class="flex gap-4">
            ${svg(s.icon, 'ic mt-0.5 size-6 text-blue-ink')}
            <div class="grow"><h4 class="font-semibold">${esc(s.title)}</h4><p class="text-soft">${esc(s.text)}</p>${i === 1 && +a.beforeHours > 0 && +a.afterHours > 0 ? `
              <dl class="mt-4 grid gap-2.5">
                <div class="bar"><dt class="text-soft">Before</dt><dd style="--h:10;--c:var(--blue)">${+a.beforeHours} hours</dd></div>
                <div class="bar"><dt class="text-soft">After</dt><dd style="--h:${(10 * a.afterHours / a.beforeHours).toFixed(2)};--c:var(--green)">${+a.afterHours} hours</dd></div>
              </dl>` : ''}</div>
          </li>`).join('');

const mainSkills = c => list(c.mainSkills).map((m, i) => `
        <article class="glass reveal flex flex-col gap-6 p-6 sm:p-8" style="--d:${i * 0.1}s">
          <div class="flex items-center gap-5">
            <div class="tile is-${star(m.name)?.[0] ?? 'python'}">${svg(m.icon, 'size-11 sm:size-13')}</div>
            <h3 class="text-[2rem] leading-tight tracking-tight sm:text-[2.375rem]">${esc(m.name)}</h3>
          </div>
          <p class="text-[1.0625rem] text-soft">${esc(m.text)}</p>
          <ul class="mt-auto flex flex-wrap gap-2" aria-label="Used with">${list(m.usedWith).map(x => badge(x)).join('')}</ul>
          <a href="#projects" data-show="${esc(m.filter)}" class="card-link -mb-2">See my ${esc(m.name)} projects${svg('down')}</a>
        </article>`).join('');

const skills = c => list(c.skills).map((g, i, all) => `
        <div class="reveal grid gap-3 ${i < all.length - 1 ? 'border-b border-line ' : ''}py-6 md:grid-cols-[252px_minmax(0,1fr)] md:items-center md:gap-8">
          <dt class="font-head text-lg font-semibold">${esc(g.group)}</dt>
          <dd><ul class="flex flex-wrap gap-2.5">${list(g.items).map(x => badge(x, /soft/i.test(g.group))).join('')}</ul></dd>
        </div>`).join('');

const filters = c => list(c.filters).map(f => `
        <button type="button" class="chip" data-filter="${esc(f.key)}" aria-pressed="false">${svg(f.icon)}${esc(f.label)}</button>`).join('');

const projects = c => list(c.projects).map((p, i) => `
        <article class="glass card reveal" data-tags="${esc(list(p.filters).join(' '))}" style="--d:${i % 2 * 0.08}s">${list(p.flow).length ? `
          <ol class="flow" aria-label="${esc(p.flowLabel)}">${list(p.flow).map(f => `<li><b>${svg(f.icon)}</b>${esc(f.label)}</li>`).join('')}</ol>` : ''}
          <div class="flex grow flex-col gap-4 p-6 sm:p-7">
            <div><h3 class="text-2xl leading-tight tracking-tight">${esc(p.name)}</h3><p class="mt-1 text-soft">${esc(p.tagline)}</p></div>
            <div class="tabs" role="tablist" aria-label="About ${esc(p.name)}">
              <button type="button" role="tab" id="p${i}-a" aria-controls="p${i}-1" aria-selected="true">Problem</button>
              <button type="button" role="tab" id="p${i}-b" aria-controls="p${i}-2" aria-selected="false" tabindex="-1">How it works</button>
            </div>
            <div class="panes">
              <div role="tabpanel" id="p${i}-1" aria-labelledby="p${i}-a" class="on"><p>${esc(p.problem)}</p></div>
              <div role="tabpanel" id="p${i}-2" aria-labelledby="p${i}-b"><ul>${list(p.how).map(h => `<li>${esc(h)}</li>`).join('')}</ul></div>
            </div>
            <ul class="mt-auto flex flex-wrap gap-2 pt-1" aria-label="Built with">${list(p.tech).map(tag).join('')}</ul>
            <div class="flex flex-wrap items-center gap-x-6">${web(p.demo) ? `
              <a class="card-link" href="${web(p.demo)}" target="_blank" rel="noopener">${svg('out')}Live demo<span class="sr-only">: ${esc(p.name)}</span></a>` : ''}${web(p.github) ? `
              <a class="card-link" href="${web(p.github)}" target="_blank" rel="noopener">${svg('github')}GitHub<span class="sr-only">: ${esc(p.name)}</span></a>` : ''}${p.note ? `
              <span class="text-sm text-soft">${esc(p.note)}</span>` : ''}
            </div>
          </div>
        </article>`).join('\n');

const experience = c => list(c.experience).map(e => {
  const full = list(e.points).length > 0;
  return `
        <li${e.current ? ' data-now' : ''}${full ? ' data-card' : ''}>
          <p class="when">${esc(e.when)}</p>
          <div class="reveal${full ? ' glass mt-3 p-6 sm:p-8 min-[860px]:mt-0' : ''}">
            <h3 class="text-[1.375rem] leading-snug">${esc(e.title)}</h3>
            <p class="mt-0.5 text-[1.0625rem] text-soft">${esc(e.place)}</p>${full ? `
            <ul class="facts mt-5 max-w-[70ch]">${list(e.points).map(x => `<li>${rich(x)}</li>`).join('')}</ul>` : ''}${list(e.tech).length ? `
            <ul class="mt-6 flex flex-wrap gap-2" aria-label="Used here">${e.tech.map(tag).join('')}</ul>` : ''}
          </div>
        </li>`;
}).join('');

const person = c => JSON.stringify({
  '@context': 'https://schema.org', '@type': 'Person', name: c.name, jobTitle: c.jobTitle,
  worksFor: { '@type': 'Organization', name: c.employer }, url: c.seo.url,
  address: { '@type': 'PostalAddress', addressLocality: c.city, addressRegion: c.region, addressCountry: c.country },
  knowsAbout: list(c.skills).flatMap(g => list(g.items).map(x => x.label)), sameAs: [c.links.github, c.links.linkedin],
}).replace(/</g, '\\u003c');

export function render(template, c) {
  const slots = {
    title: esc(c.seo.title), description: esc(c.seo.description), shareText: esc(c.seo.shareText), url: web(c.seo.url), person: person(c),
    fullName: esc(c.name), name: name(c), photo: photo(c), headline: keep(c.headline), intro: esc(c.intro), resumeFile: esc(encodeURI(c.resumeFile)),
    email: esc(c.links.email), github: web(c.links.github), linkedin: web(c.links.linkedin), demoCaption: esc(c.demoCaption),
    aboutLead: esc(c.about.lead), aboutText: list(c.about.paragraphs).map(p => `<p>${rich(p)}</p>`).join('\n          '),
    stepsTitle: esc(c.about.stepsTitle), steps: steps(c.about), mainSkills: mainSkills(c), skills: skills(c), filters: filters(c),
    projects: projects(c), experience: experience(c), contactText: esc(c.contact.text), formEndpoint: web(c.contact.formEndpoint),
    place: esc([c.city, c.country].filter(Boolean).join(', ')),
  };
  return template.replace(/\{\{(\w+)\}\}/g, (all, key) => {
    if (!(key in slots)) throw new Error(`Unknown slot ${all} in template.html`);
    return slots[key];
  });
}
