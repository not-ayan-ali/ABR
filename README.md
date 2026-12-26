# ABR — Urdu Novel Reading & Publishing Platform

ABR is an Urdu reading and publishing platform for novels, poetry and short writings, consisting of three projects:
1. **`abr-admin`**: A web dashboard for the writer to manage novels and episodes and view analytics. Built with React, Vite, TypeScript, and Tailwind CSS.
2. **`abr-mobile`**: The reader-facing mobile application built with React Native and Expo (Expo Router), featuring an Urdu (right-to-left) and English interface, a guided tour, Noto Nastaliq Urdu typography, device-based profiles, reading progress tracking, favorites, and themes.
3. **`abr-website`**: A one-page Urdu landing page. Plain HTML, no build step.

The latest audit, with what was fixed and what is left, is in [`AUDIT.md`](AUDIT.md).

---

## Getting Started Locally

### Prerequisites
- Node.js 22
- Supabase account & project

### 1. Supabase Setup
1. Create a Supabase project.
2. Run the SQL script found in `supabase/schema.sql` in the Supabase SQL Editor
   (it creates the tables, RLS policies, `updated_at` triggers, the
   `novel-covers` storage bucket, and its access policies).
3. The `novel-covers` bucket is created public by the script; cover uploads are
   restricted to the authenticated writer via RLS.

4. **Create the writer's account and make it an admin.** Signing in is not
   enough to manage content; the account must also be listed in `admins`.
   Under Authentication > Users, add the writer, then run in the SQL Editor:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'writer@example.com'
   on conflict do nothing;
   ```
5. **Switch off public sign-ups** (Authentication settings > Allow new users to
   sign up). Only the writer ever needs an account.

> **Updating an existing project:** re-run `schema.sql`, then do step 4 straight
> away. Until then the admin panel refuses everyone, including the writer. The
> reader app is not affected. Run the script **before** releasing a new version of
> the reader app, which may need its new columns and views.

### 2. Running `abr-admin`
```bash
cd abr-admin
npm install
cp .env.example .env   # then fill in your Supabase project URL and anon key
npm run dev
```

### 3. Running `abr-mobile`
```bash
cd abr-mobile
npm install
cp .env.example .env   # then fill in your Supabase project URL and anon key
npx expo start
```

> **Environment variables:** both apps read their Supabase project URL and
> public anon key from environment variables (`VITE_SUPABASE_URL` /
> `VITE_SUPABASE_ANON_KEY` in `abr-admin`, `EXPO_PUBLIC_SUPABASE_URL` /
> `EXPO_PUBLIC_SUPABASE_ANON_KEY` in `abr-mobile`). Each project ships a
> `.env.example`; copy it to `.env` and fill in the values from your Supabase
> dashboard (Project Settings > API). `.env` files are git-ignored — never
> commit them, and never use a `service_role` key in either app.

---

## Deployment

### Deploying `abr-admin` to Netlify
If you connect the repository, set the base directory to `abr-admin`.

`abr-admin` includes a `netlify.toml` (build command `npm run build`,
publish dir `dist`). Deploy with either:

```bash
cd abr-admin
npm install
npm run build          # produces dist/
# then drag dist/ into Netlify Drop, or connect the repo in the Netlify UI
```

**Important:** Netlify does not read `.env` files at build time. Set the
variables in the Netlify dashboard (Site settings > Environment
variables): `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Do not set
`NODE_ENV=production`; npm would skip the build tools and the build would fail.

**Hosted Privacy Policy URL:** Once deployed to Netlify (or your custom domain), the Privacy Policy web page is publicly available at:
`https://<your-netlify-site>/privacy.html` (e.g. `https://abr-app.netlify.app/privacy.html`).

### Deploying `abr-website`
Connect the repository as a second Netlify site with the base directory
`abr-website`. When the public APK is ready, swap the "coming soon" label in
`index.html` for the download link (the link is in a comment there).

### Test APK
The **Test APK** workflow (GitHub > Actions) builds an APK that installs directly
on an Android phone. Without any setup you get `abr-preview`, which runs on
built-in sample novels and needs no Supabase project. For `abr-test`, which uses
your real data, add `EXPO_PUBLIC_SUPABASE_URL` and
`EXPO_PUBLIC_SUPABASE_ANON_KEY` once, as repository **variables** under
Settings > Secrets and variables > Actions. The finished APK is under
"Artifacts" on the run's page. It is signed with a debug key, so it cannot be
uploaded to the Play Store or offered to readers: anyone could sign an "update" for
it, and phones refuse to replace it with a properly signed version.

### The APK for the website
The app is offered on the website first and on Google Play later. Build the public
APK with EAS, which creates and keeps a private signing key. Do the login and
`env:create` steps from the next section first, then:

```bash
cd abr-mobile
npx eas-cli build --platform android --profile website
```

Download the APK, save it as `abr-website/abr.apk` and swap the label as described
under "Deploying `abr-website`". Keep the same Expo account: every later version must
be signed with the same key. When the app goes to Google Play, give Play that key too
(Play Console > App signing), so that readers who installed from the website can update.

### Building `abr-mobile` for release
`eas.json` is configured (`production` profile builds an Android App
Bundle). EAS does not see your git-ignored `.env`, and an app built without
the Supabase values closes as soon as it opens, so store them in EAS first:

```bash
cd abr-mobile
npx eas-cli login
npx eas-cli init       # once: links the project to your Expo account
npx eas-cli env:create --environment production --visibility plaintext --name EXPO_PUBLIC_SUPABASE_URL --value https://...
npx eas-cli env:create --environment production --visibility plaintext --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value ...
npx eas-cli env:create --environment production --visibility plaintext --name EXPO_PUBLIC_PRIVACY_POLICY_URL --value https://.../privacy.html
npx eas-cli build --platform android --profile production
```

---

## Security

- **Writer:** only accounts in the `admins` table can change content, see drafts,
  upload covers or read the dashboard. The database enforces this, not the panel.
- **Readers:** there is no login. Each app install has a random ID, sent as the
  `x-device-id` header, and the database only shows it its own rows. Averages come
  from a view that does not reveal who rated what.
- **Known limit:** with no login, someone technical could invent device IDs and
  submit extra ratings. Stopping that needs reader accounts or app attestation.

`supabase/tests/run.sh` checks these rules on an empty scratch PostgreSQL
database. Run it after any change to `schema.sql`.

---

## Tech Stack
- **Backend:** Supabase (PostgreSQL & Storage)
- **Admin Web:** React, Vite, TypeScript, Tailwind CSS, Lucide Icons, Recharts
- **Mobile App:** React Native, Expo, Expo Router, AsyncStorage
