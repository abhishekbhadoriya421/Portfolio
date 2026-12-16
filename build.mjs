// npm run build: compiles Tailwind into template.html, then makes index.html from content.json.
// node build.mjs --content: skips Tailwind. Enough after editing content.json by hand.
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { render } from './render.js';

let template = readFileSync('template.html', 'utf8');

if (!process.argv.includes('--content')) {
  writeFileSync('.build.html', template.replace(/<style[\s\S]*?<\/style>/g, ''));
  execSync('npx @tailwindcss/cli -i tailwind.css -o .build.css --minify', { stdio: 'inherit' });
  const css = readFileSync('.build.css', 'utf8').trim();
  template = template.replace(/(<style id="tailwind">)[\s\S]*?(<\/style>)/, (_, open, close) => open + css + close);
  writeFileSync('template.html', template);
  rmSync('.build.html');
  rmSync('.build.css');
}

writeFileSync('index.html', render(template, JSON.parse(readFileSync('content.json', 'utf8'))));
console.log('index.html updated');
