# AEGEE-Aachen website

The website of **AEGEE-Aachen e.V.** (www.aegee-aachen.org), in German and English.

- **For board members:** you edit everything in a web editor (Pages CMS), with no code involved. See [Part 1](#part-1--editing-the-website-board-members).
- **For the tech person:** the site is a static site built with [Eleventy](https://www.11ty.dev/). GitHub Actions uploads it to the Apache server automatically. See [Part 2](#part-2--technical-setup).

---

## Part 1 – Editing the website (board members)

### Log in
1. Go to **https://app.pagescms.org** and sign in with GitHub.
   - Ask the webmaster to add you to the GitHub repository.
   - Pages CMS can also invite collaborators by email.
2. Open the repository **aegee-aachen-website**.
3. In the left menu you'll find the sections of the site:

| Menu entry | What you change there |
|---|---|
| 👥 **Vorstand & Team** | Board, Content Committee (Arbeitsstab), Advisory Board, patrons, with names, roles and photos |
| ⚙️ **Allgemeine Infos** | Google Form link for membership, email addresses, Stammtisch time and place, Instagram/Facebook, addresses |
| 🏠 **Startseite** | Texts on the homepage and the big background image |
| 🌍 **Neues & Aktivitäten** | The 6 activities (homepage tiles and activities page) and the "Was steht an?" text |
| ✈️ **Erasmus** | The Erasmus page (replaces www.erasmus-aachen.de): info for incoming students, Social Drink, Key to Aachen brochure, tutor recruitment with the application form link |
| ✍️ **Mitglied werden** | Membership page texts: fee, merch, consent |
| ☰ **Menü** | Menu items |
| ⚖️ / 🔒 **Impressum / Datenschutz** | Legal texts. **Only change these after agreeing with the board.** |

4. Make your changes and click **Save**. The live website updates **about 1–2 minutes later**.

### Common tasks

**New board after the General Assembly**
In *Vorstand & Team* → group *Unser Vorstand* → edit, add or remove people, then Save.
- The Impressum ("Vertreten durch den Vorstand") updates **automatically**.
- Photos: upload any photo, ideally square. The site resizes it automatically. If a person has no photo, their initials are shown.
- You can reorder people by dragging.

**Change the membership form link**
In *Allgemeine Infos* → "Link zum Google-Formular". If you leave it empty, the page shows the info email address instead of a button.

**Stammtisch moves to another day or place**
In *Allgemeine Infos* → Stammtisch fields. They are used on the homepage, the activities page and the join page.

**Add or change an activity**
In *Neues & Aktivitäten* → *Aktivitäten*.
- Icon: any free Font Awesome icon name, e.g. `globe`, `music`, `users`, `camera`. Search at <https://fontawesome.com/search?ic=free>. If the name is wrong, a star is shown.
- Colour: blue, red, yellow, green or purple.

**Replace the Satzung (statutes) PDF**
In Pages CMS → *Media* → upload the new file as **`satzung.pdf`**, replacing the old one.

### Text tips
- Every text has a **Deutsch** and an **English** field. If you leave *English* empty, the German text is shown on the English page.
- `**bold**` makes text **bold**. `[link text](https://…)` makes a link. An empty line starts a new paragraph.
- Email addresses can be written normally. They are hidden from spam bots automatically.
- Made a mistake? Every save is stored in the history on GitHub, so the webmaster can restore any earlier version.

---

## Part 2 – Technical setup

### How it works
```
Pages CMS (web editor) ──commit──▶ GitHub repo ──GitHub Action──▶ npm run build ──rsync/FTP──▶ Apache server
```
- All **content** lives in `src/_data/*.yml`: one file per topic, with German and English side by side.
- **Templates** are in `src/pages/*.njk` (each page is built once per language) and `src/_includes/`.
- **Design** is in `src/assets/css/style.css`. The brand colours and fonts are CSS variables at the top.
- The site does not use jQuery, Bootstrap, Google Fonts, cookies or trackers. Fonts (Bebas Neue, Open Sans) and icons (Font Awesome Free, CC BY 4.0) are self-hosted.

| URL (DE) | URL (EN) | Template | Content file |
|---|---|---|---|
| `/` | `/en/` | `pages/index.njk` | `home.yml`, `activities.yml` |
| `/team/` | `/en/team/` | `pages/team.njk` | `team.yml` |
| `/aktivitaeten/` | `/en/activities/` | `pages/activities.njk` | `activities.yml` |
| `/erasmus/` | `/en/erasmus/` | `pages/erasmus.njk` | `erasmus.yml` |
| `/mitglied-werden/` | `/en/join/` | `pages/join.njk` | `membership.yml` |
| `/kontakt/` | `/en/contact/` | `pages/contact.njk` | `legal.yml`, `site.yml`, `team.yml` |
| `/datenschutz/` | `/en/privacy/` | `pages/privacy.njk` | `privacy.yml` |

The URLs are defined in `src/_data/routes.js`. The old URLs (`board.php?lang=en` etc.) redirect to the new ones with a 301 via `src/.htaccess`.

### Run locally
Requires Node.js 20 or newer.
```bash
npm install
npm start          # dev server with live reload on http://localhost:8080
npm run build      # build into _site/
npm run check      # check internal links in _site/
```

### One-time setup
1. **GitHub:** create a repository (ideally in an AEGEE-Aachen organisation account, not a personal one) and push this folder:
   ```bash
   git init && git add . && git commit -m "New website"
   git branch -M main
   git remote add origin git@github.com:<org>/aegee-aachen-website.git
   git push -u origin main
   ```
2. **Server access for the deploy.** In GitHub → *Settings → Secrets and variables → Actions*:
   - Variables:
     - `DEPLOY_METHOD`: `ssh` (recommended) or `ftp`
     - `DEPLOY_HOST`
     - `DEPLOY_USER`
     - `DEPLOY_PATH`: the web root, with a trailing slash
     - `DEPLOY_PORT`: optional
   - Secrets:
     - `DEPLOY_SSH_KEY`: a private key whose public key is in the server's `~/.ssh/authorized_keys`
     - or `DEPLOY_PASSWORD`, for FTP(S)

   Until `DEPLOY_HOST` is set, the workflow only builds and checks the site.
3. **Apache** must allow `.htaccess` (`AllowOverride All`) and have `mod_rewrite` enabled for the redirects.
   - The deploy does **not** delete anything on the server, so old files (e.g. `/wordpress/`, old `*.php`) stay.
   - `DirectoryIndex index.html` ensures the new homepage wins over the old `index.php`.
   - Once the new site is live and checked, the old PHP files can be removed by hand. The redirects keep working without them.
4. **Pages CMS:** at <https://app.pagescms.org>, sign in with GitHub, install the Pages CMS GitHub app for the repository and open it. The editor forms come from `.pages.yml`.
   - Pages CMS rewrites the YAML file when saving, so comments in `src/_data/*.yml` may disappear. That's fine; the field descriptions in `.pages.yml` carry the help texts.
5. **Before switching over, test** a full deploy to a sub-folder or staging domain first.

### To check with the board (open points from the migration)
- [ ] **Google Form:** create the membership form with the same fields as the old one: name, gender, address, birthday, nationality, email, mobile, university and study subject, plus checkboxes for the Satzung and privacy consent. Then put its link in *Allgemeine Infos*.
- [ ] **Privacy policy (`privacy.yml`):**
  - The controller address is *Templergraben 55*, but the Impressum says *Elisabethstr. 16*. Which one is right?
  - The reCaptcha and Facebook app sections were removed, because the new site uses neither.
  - The **Google Forms** section is new and needs review.
  - Consider adding a section about the web server's logs.
  - The second processing group "13" was renumbered to **14**.
- [ ] The **merch link** (`/merch`) on the old site was dead. Add a new link in *Allgemeine Infos* or leave it empty.
- [ ] **English translations of the membership texts** (fee and consent) are new and need checking.
- [ ] The team data was copied from the old site (2023) and needs updating.
- [ ] **Erasmus page:**
  - It replaces www.erasmus-aachen.de. Point that domain at this site; the `.htaccess` already redirects its old pages.
  - The German texts of the incoming sections and the English texts of the tutor section are new translations.
  - The "Key to Aachen" PDF is the 2018/19 edition. Upload a newer one if there is one.
  - Check that the tutor application Google Form is still the current one.
- [ ] Legal texts mention the TMG, which has been replaced by the DDG since 2024. Have the Impressum disclaimer reviewed.
