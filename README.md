# Portfolio

Source of https://abhishekbhadoriya421.github.io/Portfolio/

The whole site is one file, `index.html`. Its CSS, JavaScript, icons and fonts are all inside it.

| To change | Do this |
|---|---|
| Text, links or projects | Edit `index.html`, then commit and push. No build needed. |
| Resume | Replace `Abhishek_Bhadoriya_Resume.pdf` and keep the same file name. |
| Make the contact form send messages directly | Create a free form at formspree.io and paste its address into `FORM_ENDPOINT` near the end of `index.html`. |
| Colours, or a Tailwind class the page doesn't use yet | Edit `tailwind.css` or `index.html`, run `npm install` once, then `npm run build`. |

GitHub Pages publishes the `gh-pages` branch. The `main` branch holds the older React version, which Vercel still hosts. `vercel.json` tells Vercel to skip `gh-pages`.
