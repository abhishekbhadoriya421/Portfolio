// Private editor. GitHub decides who can save: every request carries the owner's key,
// and GitHub refuses writes from anyone else. The key stays in memory only.
import { render } from './render.js';

const OWNER = 'abhishekbhadoriya421', REPO = 'Portfolio', BRANCH = 'gh-pages';
const API = `https://api.github.com/repos/${OWNER}/${REPO}`;
const MOVED = 'The site changed somewhere else while you were editing. Copy your new text, reload this page and try again.';
const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

let key = '', head = '', template = '', content = null, icons = [];
let photo = { kind: 'none' };          // none | saved (already on the site) | new (chosen now)
let dirty = false;

/* ---------- GitHub ---------- */
const github = async (url, { raw, ...opt } = {}) => {
  let res;
  try {
    res = await fetch(url, { cache: 'no-store', ...opt, headers: { Authorization: `Bearer ${key}`, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' } });
  } catch { throw new Error("Couldn't reach GitHub. Check your internet and try again."); }
  if (res.status === 401) throw new Error('GitHub did not accept this key. It may be mistyped or expired.');
  if (res.status === 403 || res.status === 404) throw new Error('This key cannot edit the Portfolio repository. Make a key for Portfolio with Contents set to Read and write.');
  if (res.status === 409 || res.status === 422) throw new Error(MOVED);
  if (!res.ok) throw new Error(`GitHub had a problem (${res.status}). Try again in a minute.`);
  return raw ? res.blob() : res.json();
};
const send = (path, body, method = 'POST') => github(API + path, { method, body: JSON.stringify(body) });
const file = path => github(`${API}/contents/${path}?ref=${head}`, { raw: true });
const latest = async () => (await github(`${API}/git/ref/heads/${BRANCH}`)).object.sha;
const base64 = async blob => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
};

/* ---------- Login ---------- */
$('#login-form').addEventListener('submit', async e => {
  e.preventDefault();
  const button = $('#login-form button');
  button.disabled = true;
  $('#login-msg').textContent = '';
  key = $('#key').value.trim();
  try {
    if (!/^\w+$/.test(key)) throw new Error('That does not look like a GitHub key. It starts with github_pat_.');
    const me = await github('https://api.github.com/user');
    if (me.login.toLowerCase() !== OWNER) throw new Error(`This key belongs to ${me.login}. Only ${OWNER} can edit this site.`);
    await send('/git/blobs', { content: 'login check', encoding: 'utf-8' });   // proves the key can write; changes nothing on the site
    head = await latest();
    template = await (await file('template.html')).text();
    content = JSON.parse(await (await file('content.json')).text());
    icons = [...template.matchAll(/id="i-([a-z0-9-]+)"/g)].map(m => m[1]).sort();
    if (content.photo) await showSaved(await file(content.photo.split('?')[0])); else drawPhoto();
    drawFields();
    $('#key').value = '';
    $('#login').hidden = true;
    $('#editor').hidden = $('#bar').hidden = false;
    scrollTo(0, 0);
  } catch (err) { key = ''; $('#login-msg').textContent = err.message; }
  button.disabled = false;
});

/* ---------- Photo ---------- */
const canvas = $('#photo'), pen = canvas.getContext('2d');
const drawPhoto = () => {
  pen.clearRect(0, 0, 640, 640);
  $('#photo-remove').hidden = photo.kind === 'none';
  $('#crop').hidden = photo.kind !== 'new';
  if (photo.kind === 'none') {
    pen.fillStyle = '#a8b6c4'; pen.font = '56px system-ui'; pen.textAlign = 'center';
    pen.fillText('No photo', 320, 340);
    return;
  }
  const { image } = photo, size = Math.min(image.width, image.height) / $('#zoom').value;
  pen.fillStyle = '#fff'; pen.fillRect(0, 0, 640, 640);
  pen.drawImage(image, (image.width - size) * $('#move-x').value, (image.height - size) * $('#move-y').value, size, size, 0, 0, 640, 640);
};
const resetCrop = y => { $('#zoom').value = 1; $('#move-x').value = 0.5; $('#move-y').value = y; };
const showSaved = async blob => { photo = { kind: 'saved', image: await createImageBitmap(blob) }; resetCrop(0.5); drawPhoto(); };
// Redrawing on a canvas also drops hidden data such as the place where the photo was taken.
const photoBlob = () => new Promise(done => canvas.toBlob(done, 'image/jpeg', 0.86));

const say = (text, bad) => { $('#msg').textContent = text; $('#msg').className = bad ? 'bad' : ''; };
const changed = () => { dirty = true; say('You have unsaved changes.'); };

$('#photo-file').addEventListener('change', async e => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    photo = { kind: 'new', image: await createImageBitmap(f) };
    resetCrop(0.2);
    $('#photo-msg').textContent = 'Use the sliders to fit your face, then save.';
    drawPhoto(); changed();
  } catch { $('#photo-msg').textContent = "This photo can't be opened here. Try a JPG or PNG."; }
  e.target.value = '';
});
['#zoom', '#move-x', '#move-y'].forEach(s => $(s).addEventListener('input', drawPhoto));
$('#photo-remove').addEventListener('click', () => {
  photo = { kind: 'none' };
  $('#photo-msg').textContent = 'The photo will be gone after you save.';
  drawPhoto(); changed();
});

/* ---------- Fields, made from whatever content.json holds ---------- */
const SKIP = new Set(['photo', 'resumeFile']);
const LONG = new Set(['headline', 'intro', 'lead', 'paragraphs', 'text', 'problem', 'how', 'points', 'description', 'shareText']);
const NAMES = {
  mainSkills: 'Main skills (the two big cards)', skills: 'All skills', demoCaption: 'Text under the code demo', about: 'About me', lead: 'First paragraph',
  paragraphs: 'More paragraphs', stepsTitle: 'Steps heading', beforeHours: 'Hours before', afterHours: 'Hours after', filter: 'Project filter it opens',
  filters: 'Project filters', flow: 'Diagram steps', flowLabel: 'What the diagram shows', how: 'How it works', tech: 'Tech tags', github: 'GitHub link',
  demo: 'Live demo link', linkedin: 'LinkedIn link', experience: 'Experience and education', when: 'Dates', current: 'Happening now',
  place: 'Company or college', points: 'Bullet points', formEndpoint: 'Form address', seo: 'Google and share text', url: 'Site address', shareText: 'Text when the link is shared',
};
const HINTS = {
  points: 'Put ** around words to make them bold, like **100,000 students**.',
  formEndpoint: "Leave empty to open the visitor's email app. To get messages directly, paste your Formspree address.",
  demo: 'Leave empty if there is no live demo.',
  url: 'Change this only if the site moves.',
  tech: 'Python shows in blue and Node.js in green.',
};
const tile = { icon: 'server', label: '' };
const SHAPES = { flow: tile, usedWith: tile, items: tile };      // a new entry when its list is empty
const nice = k => NAMES[k] ?? k.replace(/([A-Z])/g, m => ' ' + m.toLowerCase()).replace(/^./, c => c.toUpperCase());
const titleOf = (v, i) => v.name || v.title || v.label || v.group || `Item ${i + 1}`;
const blank = (v, k) => Array.isArray(v) ? [] : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([n, x]) => [n, blank(x, n)]))
  : typeof v === 'boolean' ? false : typeof v === 'number' ? 0 : k === 'icon' ? 'server' : '';
const hint = k => HINTS[k] ? [el('p', { className: 'hint', textContent: HINTS[k] })] : [];
let count = 0;

const input = (obj, i, k) => {
  const v = obj[i], id = 'f' + count++;
  let box;
  if (k === 'icon') {
    box = el('select', { id }, ...[...new Set([v, ...icons])].map(n => new Option(n, n)));
    box.value = v;
  } else if (typeof v === 'boolean') box = el('input', { id, type: 'checkbox', checked: v });
  else if (typeof v === 'number') box = el('input', { id, type: 'number', min: 0, step: 'any', value: v });
  else box = LONG.has(k) ? el('textarea', { id, value: v }) : el('input', { id, type: 'text', value: v });
  box.addEventListener('input', () => {
    obj[i] = box.type === 'checkbox' ? box.checked : box.type === 'number' ? Number(box.value) : box.value;
    changed();
  });
  return box;
};
const field = (obj, k) => {
  const v = obj[k];
  if (Array.isArray(v)) return listOf(v, k);
  if (v && typeof v === 'object') return el('div', { className: 'group' }, el('strong', { textContent: nice(k) }), ...fieldsOf(v));
  const box = input(obj, k, k), tick = box.type === 'checkbox';
  return el('div', {}, el('label', { htmlFor: box.id }, ...(tick ? [box] : []), nice(k)), ...(tick ? [] : [box]), ...hint(k));
};
const fieldsOf = obj => Object.keys(obj).filter(k => !SKIP.has(k)).map(k => field(obj, k));

const listOf = (arr, k) => {
  const wrap = el('div', { className: 'group' });
  const sample = arr.length ? blank(arr[0], k) : SHAPES[k] ?? '';
  const draw = openAt => {
    const rows = arr.map((v, i) => {
      const thing = typeof v === 'object' ? titleOf(v, i) : `${nice(k)} ${i + 1}`;
      const act = (text, fn, off) => el('button', { type: 'button', textContent: text, disabled: !!off, ariaLabel: `${text}: ${thing}`, onclick: () => { if (fn() !== false) { changed(); draw(); } } });
      const swap = j => () => { [arr[i], arr[j]] = [arr[j], arr[i]]; };
      const tools = el('div', { className: 'tools' },
        act('Move up', swap(i - 1), i === 0),
        act('Move down', swap(i + 1), i === arr.length - 1),
        act('Delete', () => confirm(`Delete "${thing}"?`) && (arr.splice(i, 1), true)));
      if (typeof v === 'object') return el('details', { className: 'item', open: i === openAt }, el('summary', { textContent: thing }), ...fieldsOf(v), tools);
      const box = input(arr, i, k);
      box.ariaLabel = thing;
      return el('div', { className: 'item small' }, box, tools);
    });
    wrap.replaceChildren(el('strong', { textContent: nice(k) }), ...hint(k), ...rows,
      el('button', { type: 'button', className: 'add', textContent: 'Add new', ariaLabel: `Add new: ${nice(k)}`, onclick: () => { arr.push(structuredClone(sample)); changed(); draw(arr.length - 1); } }));
  };
  draw();
  return wrap;
};
const drawFields = () => {
  const keys = Object.keys(content).filter(k => !SKIP.has(k)), big = keys.filter(k => typeof content[k] === 'object');
  const part = (title, open, ...kids) => el('details', { open }, el('summary', { textContent: title }), ...kids);
  $('#fields').replaceChildren(
    part('Name and top of the page', true, ...keys.filter(k => !big.includes(k)).map(k => field(content, k))),
    ...big.map(k => part(nice(k), false, ...(Array.isArray(content[k]) ? [listOf(content[k], k)] : fieldsOf(content[k])))));
};

/* ---------- Preview and save ---------- */
const problem = () => {
  if (!content.name.trim()) return 'Enter your name before saving.';
  if (!/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(content.links.email)) return 'The email address in Links does not look right.';
  const links = [['GitHub link', content.links.github], ['LinkedIn link', content.links.linkedin], ['Form address', content.contact.formEndpoint], ['Site address', content.seo.url],
    ...content.projects.flatMap(p => [[`GitHub link of ${p.name}`, p.github], [`Live demo link of ${p.name}`, p.demo]])];
  const wrong = links.find(([, u]) => u && !/^https:\/\/\S+\.\S+$/.test(u));
  return wrong ? `${wrong[0]} must start with https://` : '';
};
$('#preview').addEventListener('click', () => {
  $('#frame').srcdoc = render(template, { ...content, photo: photo.kind === 'none' ? '' : canvas.toDataURL('image/jpeg', 0.86) });
  $('#preview-box').showModal();
});
$('#preview-close').addEventListener('click', () => $('#preview-box').close());

$('#save').addEventListener('click', async () => {
  const wrong = problem();
  if (wrong) return say(wrong, true);
  $('#save').disabled = true;
  $('#editor').inert = true;                       // nothing can change while it is being saved
  say('Saving...');
  try {
    if (await latest() !== head) throw new Error(MOVED);
    const tree = [], next = structuredClone(content);
    const add = (path, body) => tree.push({ path, mode: '100644', type: 'blob', ...body });
    if (photo.kind === 'new') {
      const { sha } = await send('/git/blobs', { content: await base64(await photoBlob()), encoding: 'base64' });
      next.photo = `photo.jpg?v=${sha.slice(0, 8)}`;
      add('photo.jpg', { sha });
    } else if (photo.kind === 'none') {
      if (content.photo) add('photo.jpg', { sha: null });
      next.photo = '';
    }
    add('content.json', { content: JSON.stringify(next, null, 2) + '\n' });
    add('index.html', { content: render(template, next) });
    const base = await github(`${API}/git/commits/${head}`);
    const made = await send('/git/trees', { base_tree: base.tree.sha, tree });
    const commit = await send('/git/commits', { message: 'Update portfolio from the editor', tree: made.sha, parents: [head] });
    await send(`/git/refs/heads/${BRANCH}`, { sha: commit.sha, force: false }, 'PATCH');
    head = commit.sha;
    content.photo = next.photo;
    dirty = false;
    if (photo.kind === 'new') await showSaved(await photoBlob());
    $('#photo-msg').textContent = '';
    say('Saved. Your site updates in about a minute.');
  } catch (err) { say(err.message, true); }
  $('#save').disabled = false;
  $('#editor').inert = false;
});
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
