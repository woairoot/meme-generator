# Meme Generator

A browser-based meme maker: pick a template or upload an image, add draggable caption text, and download as PNG.

## Run locally

```bash
cd meme-generator
python3 -m http.server 8080
```

Open http://localhost:8080

## Put it online (free)

Your app is just HTML, CSS, and JavaScript — no backend required. Pick **one** option below.

### Option A: Netlify Drop (fastest, ~2 minutes)

No Git required.

1. Go to [https://app.netlify.com/drop](https://app.netlify.com/drop)
2. Sign up or log in (free).
3. Drag the **entire `meme-generator` folder** onto the page.
4. Netlify gives you a URL like `https://random-name-123.netlify.app`
5. Optional: Site settings → Domain management → change the site name.

Redeploy after edits: drag the folder again, or connect Git (Option B).

### Option B: GitHub Pages (good if you use GitHub)

1. Create a repo on [github.com/new](https://github.com/new) (e.g. `meme-generator`).
2. In Terminal:

```bash
cd /Users/jamie/Desktop/cursor/meme-generator
git init
git add index.html styles.css app.js utils.js README.md netlify.toml
git commit -m "Add meme generator"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/meme-generator.git
git push -u origin main
```

3. On GitHub: **Settings → Pages → Build and deployment**
   - Source: **Deploy from a branch**
   - Branch: `main` / folder **`/ (root)`**
4. Save. In 1–2 minutes your site is at:

   `https://YOUR_USERNAME.github.io/meme-generator/`

### Option C: Vercel

1. Go to [https://vercel.com](https://vercel.com) and sign up.
2. **Add New Project** → import your GitHub repo, or upload the folder.
3. Root directory: `meme-generator` (if the repo is the whole `cursor` folder).
4. Deploy. Vercel provides a `*.vercel.app` URL.

## Notes

- Built-in templates load from imgflip’s CDN (internet required for presets).
- Upload and download work entirely in the visitor’s browser; you don’t store their images.
- This is still a **creation tool only** — no meme feed or social posting unless you add that later.
