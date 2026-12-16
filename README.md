# Portfolio

Source of https://abhishekbhadoriya421.github.io/Portfolio/

**`content.json` holds every detail shown on the site.** `index.html` is made from it, so don't edit `index.html` by hand.

## Change details or the photo

Open https://abhishekbhadoriya421.github.io/Portfolio/edit.html, log in with a GitHub key, edit, then press **Save and publish**. The login page explains how to get the key. GitHub only accepts changes from people who can write to this repository.

## Change it on a computer

Run `git pull` first, because the editor saves straight to GitHub.

| To change | Do this |
|---|---|
| Text, links or projects | Edit `content.json`, run `node build.mjs --content`, then commit and push. |
| Resume | Replace `Abhishek_Bhadoriya_Resume.pdf` and keep the same file name. |
| Layout, the code demo or colours | Edit `template.html` or `tailwind.css`, run `npm install` once, then `npm run build`. |

GitHub Pages publishes the `gh-pages` branch. The `main` branch holds the older React version, which Vercel still hosts. `vercel.json` tells Vercel to skip `gh-pages`.
