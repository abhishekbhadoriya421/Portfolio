// Refreshes the Tailwind CSS inside index.html.
// You only need this after adding a new Tailwind class or editing tailwind.css.
// Plain text edits in index.html need no build.
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';

const page = readFileSync('index.html', 'utf8');

// Tailwind reads the markup only, without the old CSS, so unused classes drop out.
writeFileSync('.build.html', page.replace(/<style[\s\S]*?<\/style>/g, ''));
execSync('npx @tailwindcss/cli -i tailwind.css -o .build.css --minify', { stdio: 'inherit' });
const css = readFileSync('.build.css', 'utf8').trim();

const slot = /(<style id="tailwind">)[\s\S]*?(<\/style>)/;
if (!slot.test(page)) throw new Error('index.html has no <style id="tailwind"> block');
writeFileSync('index.html', page.replace(slot, (_, open, close) => open + css + close));

rmSync('.build.html');
rmSync('.build.css');
console.log(`index.html updated, ${(css.length / 1024).toFixed(0)} KB of CSS`);
