# Daily Thought

A short, well-sourced thought for every day, ready to paste into your Microsoft Teams status.

**Live site:** https://anupdhoble.github.io/thoughtofday/

React, TypeScript, Vite and Tailwind CSS, hosted on GitHub Pages. Google sign-in and sync use Firebase. There is no server to run.

## Run it

```sh
npm install
npm run dev        # http://localhost:5173/thoughtofday/
npm test           # unit tests
npm run build      # type-check and production build
```

## Where quotes come from

| Source | How it is used | Label |
| --- | --- | --- |
| Built-in library (`src/data/library.json`) | 335 lines matched word for word against public-domain books from Standard Ebooks. Bundled, so it works with every API down. | Verified |
| [Quotable open dataset](https://github.com/quotable-io/data) (MIT) | Loaded in the browser when Explore opens, pinned to one commit. About 1,400 lines after filtering. | Unconfirmed |
| [ZenQuotes](https://zenquotes.io/) | Called once a day by GitHub Actions, never by the browser. Its free tier asks for a link back, which is in the footer. | Unconfirmed |
| Gemini (optional) | Runs in the same daily job, only if a key is set. | Verified, Paraphrase or AI-generated |

Checked on 22 December 2026: `api.quotable.io` fails with an expired certificate, so the app uses its open data instead. ZenQuotes answers but sends no CORS header, which is why it is called from Actions. DummyJSON (CORS, 100 requests per window), FavQs and the community Quotable mirror also respond and are candidates for more sources.

**How AI is kept honest.** The model gets a passage from a public-domain book and suggests lines. A suggestion is credited to the author only if the same whole sentences are found in that passage, and the book's wording is what gets published. Everything else is dropped or labelled as a paraphrase or as AI-generated.

## Set-up checklist

### 1. GitHub Pages
Settings → Pages → Source: **GitHub Actions**. Every push to `main` then tests, builds and deploys.

### 2. Firestore rules (needed for sync)
The Firebase project is shared with another app, so **do not** replace its rules or run `firebase deploy` from here. In the Firebase console, open Firestore → Rules and paste the block between `BEGIN` and `END` in [`firestore.rules`](firestore.rules) inside the existing `match /databases/{database}/documents { … }`.

If the existing rules contain a catch-all such as `match /{document=**}`, check it: Firestore allows a request if *any* rule allows it, so a loose catch-all would also expose this app's data.

Until this is done, sign-in works but data stays on the device, and the app says so.

### 3. Become the owner (optional)
1. Sign in on the site, then copy your user ID from Firebase → Authentication → Users.
2. In Firestore, create the document `dailyThought/app/admins/<your user ID>`. Any field will do.
3. In GitHub, go to Settings → Secrets and variables → Actions → Variables, add `OWNER_LIBRARY` = `on`, and re-run the deploy.

**Manage** then appears in the menu. There you can add, edit, hide and import quotes. The rules enforce this, not just the hidden menu.

### 4. AI discovery (optional)
Add a Gemini API key as the Actions **secret** `GEMINI_API_KEY`. Set the variable `GEMINI_MODEL` to use a model other than the default. Never give the key a `VITE_` name, because that would publish it.

### 5. "What it means" with Gemini (optional)
Each thought gets a lightbulb that opens an explanation and lets you ask follow-up questions. It uses [Firebase AI Logic](https://firebase.google.com/docs/ai-logic), so no Gemini key is in the page. The buttons stay hidden until this is done:

1. Firebase console → **AI Logic** → Get started → choose the **Gemini Developer API** (it has a free tier).
2. Google Cloud console, same project → reCAPTCHA → create a **website** key for the domain `anupdhoble.github.io`.
3. Firebase console → **App Check** → Apps → register the web app with **reCAPTCHA Enterprise** and that key. Google requires App Check for AI Logic. Do not switch on enforcement for Firestore or Authentication unless the other app in this project is registered too.
4. GitHub → Actions → Variables: add `RECAPTCHA_SITE_KEY` with the site key (it is public), then re-run the deploy.

`GEMINI_CHAT_MODEL` changes the model. Keep the project on the Spark plan, or set a budget alert, if you want to be sure it stays free. The last 60 explanations are remembered on the device, and a dialog is limited to 8 questions.

## Wallpaper
The Wallpaper page draws a thought at the screen's own size, in the browser. There are five designs, each light or dark, and the signature text is `SIGNATURE` in `src/lib/wallpaper.ts`. It downloads one PNG, or a zip of 30 for the Windows slideshow background, which changes the picture daily without any script or extra software.

## Data model

Everything sits under one root so it cannot collide with the other app in the project:

```
dailyThought/app/quotes/{id}                    public read, owner write
dailyThought/app/admins/{uid}                   edited only in the console
dailyThought/app/users/{uid}/favorites/{id}
dailyThought/app/users/{uid}/history/{id}
dailyThought/app/users/{uid}/personalQuotes/{id}
dailyThought/app/users/{uid}/preferences/{main|activity}
```

The app opens on a sign-in page (`src/pages/Login.tsx`) and shows nothing else until someone signs in with Google or with an email and password. Anyone can create an account. Accounts are shared with the other app in the same Firebase project. This is a front door, not a lock on the quotes themselves: they are public files. Private data is protected by the Firestore rules.

If Firestore is unavailable, data is kept in local storage and moves into the account later.

## Adding quotes

- **One or two:** use Manage.
- **Many:** Manage → Import JSON, a list like `[{"text": "…", "author": "…", "category": "Focus", "attribution": "uncertain", "sourceUrl": "https://…"}]`.
- **To the verified library:** add an entry to `src/data/library.json` with `ref` set to `<standardebooks repo>/<chapter file>`, then run `npm run library:verify`. CI runs the same check.

## Adding a source

1. For a source browsers may call, extend `CollectionProvider` in `src/providers/` and implement `load()`. For one that needs a key or blocks browsers, add a function to `scripts/refresh-feed.mjs` instead.
2. Add browser sources to `PROVIDERS` in `src/providers/registry.ts` and load them in `src/state/CatalogContext.tsx`.
3. Mark quotes `uncertain` unless the wording was checked against the original.

## Notes

- The Firebase web config in `src/config/firebase.ts` is public by design. Access is controlled by the rules and the authorised domains list.
- Google Analytics runs in production, using that project's measurement ID.
- "Popularity" and "Trending" are based on how widely quoted a line is, not on visitor tracking.

Code is under the MIT licence. Quotes belong to their authors and sources.
