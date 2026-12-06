# Family Census Assistant BD

Frontend-only web app (HTML + CSS + vanilla JS) that helps enumerators read NID cards and birth certificates with Google Gemini and organise them by household. No server, no build step.

## Files (keep all 7 in the repo root, no folders)
`index.html` `style.css` `app.js` `manifest.webmanifest` `sw.js` `icon-192.png` `icon-512.png`

## Deploy on GitHub Pages
1. Create a repository. On a free GitHub plan, Pages needs a **public** repo; that only exposes this code, never your data.
2. *Add file → Upload files*, select all 7 files, *Commit changes*. (Works from Android Chrome; no folders involved.)
3. *Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save*.
4. After about a minute the app is live at `https://YOUR-NAME.github.io/REPO-NAME/`. On Android Chrome use ⋮ → *Install app* / *Add to Home screen*.
5. To update, upload the changed files again; the app refreshes itself the next time it opens online.

## Gemini API key
1. Create a key at https://aistudio.google.com/apikey
2. Google Cloud Console → *APIs & Services → Credentials* → open the key → restrict it: *Websites* = `https://YOUR-NAME.github.io/*`, *API restrictions* = Generative Language API.
3. Use a paid-tier key for citizen data (free-tier content may be used by Google to improve its products).
4. Every enumerator uses their own key: open the app, paste the key, press *Connect Gemini*.
5. The app picks the newest Flash model your key can use (Google retires model names often); change it under Settings → Gemini model.

## Privacy and security
- Data and the API key live only in the browser tab's memory. Nothing is written to localStorage, sessionStorage, cookies or the cache. Reloading erases everything, so export first.
- Gemini mode uploads document images to Google, only after the consent tick. Local OCR mode uploads no images (it downloads the OCR engine from jsDelivr once).
- The service worker caches only the app's own 7 files.
- A browser-side key can be seen by anyone who can inspect that browser or its network traffic. For production, run a small proxy (e.g. a serverless function) that holds the key as a secret, requires an enumerator login, allows only your Pages origin, rate-limits, never logs request bodies, and forwards to Gemini; then change `API` in `app.js` and send your own token instead of the key.
- Never commit real documents, exports or keys to GitHub. Confirm with the census authority that sending NID data to a third-party AI is allowed.

## Known limits
Local OCR is weak on Bangla and reads one document per photo. Crops can be rotated and reprocessed but not redrawn by hand. Only navigation and field labels switch to Bangla.

## Manual test checklist
One NID photo; one birth certificate; several separate photos; three or more documents in one photo; a 7-member household; NID + birth certificate matched to one person; edit a field; copy fields; export a household; Logout and clear.
