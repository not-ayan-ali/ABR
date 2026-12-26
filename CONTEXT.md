# CONTEXT.md — ABR Project Context

## 1. Overview & Audience
- **What ABR is:** An Urdu reading and publishing platform for novels (in episodes or as complete books), poetry and short writings.
- **Audience:**
  - **Readers:** Urdu novel enthusiasts using the mobile app (`abr-mobile`). No email/password login is required; readers are identified entirely by a stable device ID, with a display name captured once on first launch.
  - **Writer/Publisher:** A single content author using the admin web dashboard (`abr-admin`) protected by Supabase Auth to publish novels and episodes and monitor analytics.

## 2. Key Product Rules & Non-Goals
- **Key Product Rules:**
  - Readers never see login/signup/email prompts. First launch asks three questions (name, language, theme); the name is saved locally and remotely against the device ID. A guided tour then plays once on Home.
  - The interface is in Urdu (default) or English, chosen in onboarding or Settings. The novels stay in Urdu. The bottom bar starts with Home on the left in both languages.
  - Episode order is automatic (by creation/publish order) — no manual reordering in v1.
  - Reader ratings are editable (one rating per device per novel, upserted on subsequent submissions).
  - A work has a type (`novels.format`): `serial` is read in episodes, `book` is a complete book with turning pages (its episodes are the chapters), and `short` is one short piece, listed under Short Writings on Home.
  - Home's main spot slides between the most read novel (distinct readers, from the `novel_read_counts` view) and the newest one.
  - Points, levels and the daily streak are kept only on the phone (`src/rewards/`): 5 points per reading day, 10 per finished episode, chapter or writing, 50 for every seventh day in a row. The top of the six levels, اہلِ ادب, takes 12,000 points.
  - The writer's introduction and links (WhatsApp channel, Facebook, Gmail) are in `src/i18n/strings.ts` and `src/lib/writer.ts`.
  - Theme switching supports both Dark mode (default navy) and Light mode ("book paper" warm cream), controllable via Settings and defaulting to system theme.
- **Non-Goals (v1):**
  - No payments or paywalls.
  - No comments or threaded discussions (ratings/reviews only).
  - No push notifications. The bell in the top bar lists what has been published, from the `notifications` table, which database triggers fill.
  - Single writer only (no multi-author support).

## 3. Tech Stack & Architecture
- **Backend & Database:** Supabase (PostgreSQL + File Storage on free tier).
- **Mobile App (`abr-mobile`):** React Native + Expo (Expo Router), layout direction set from the chosen language on the root view (not React Native's `I18nManager`), Noto Nastaliq Urdu for Urdu text, Playfair Display and Inter for English. All text goes through `src/components/T.tsx`, which keeps Android from cutting off Nastaliq letters.
- **Admin Panel (`abr-admin`):** React (web) + Vite + TypeScript, English/LTR interface, Inter font, Recharts for analytics.

## 4. Design System Summary
- **Dark Theme (Default):**
  - Background/Surface: `#08122d`
  - Surfaces tiers: `#040c28`, `#111a36`, `#151e3a`, `#202945`, `#2b3451`, `#2f3856`
  - Text (`on-surface`): `#dce1ff`, Variant: `#c6c6ce`
  - Primary / Accent (Silver-lilac): `#bfc5e4`
  - Secondary / Gold Accent (Primary CTA, active states, ratings): `#e9c176`
- **Light Theme ("Book Paper" Mode):**
  - Background: `#f6f1e7`
  - Surfaces: `#efe8d8`, `#e7ded0`
  - Text: `#2a2418`, Variant: `#6b6255`
  - Gold Accent (Antique Gold): `#c5a059`
- **Shape & Elevation Rules** (changed by the owner in December 2026; these replace the original square, flat design):
  - Rounded corners everywhere: 10, 16 or 24px (`src/theme/layout.ts`), and full pills for chips, badges and icon buttons.
  - Depth from surface container tiers and hairline borders. Blur only for cover backdrops and behind the guided tour; a shadow only under the cover on Novel Details.
  - Motion is short and quiet: the start animation, buttons that sink slightly, lists that fade in.
  - Thin line icons (Material Symbols Outlined weight 1-1.5px), filled only when toggled active.

- **Logo:** traced from the owner's artwork into `abr-mobile/src/brand/logoPaths.ts`. The navy bar with the gold ABR letters stays above all four tabs.

## 5. Data Model Summary (Supabase)
- `novels`: id, title, author, synopsis, cover_image_url, category, age_rating, format, status, created_at, updated_at
- `admins`: user_id, created_at (who may manage content; being signed in is not enough)
- `episodes`: id, novel_id, title, "order", body, text_align, status, published_at, created_at, updated_at
- `favorites`: id, device_id, novel_id, created_at (unique constraint on device_id + novel_id)
- `readers`: device_id, username, created_at
- `reading_progress`: id, device_id, episode_id, progress_percent, scroll_position, last_read_at (unique on device_id + episode_id)
- `ratings`: id, device_id, novel_id, rating (1-5), created_at, updated_at (unique on device_id + novel_id)
- `notifications`: id, title, message, related_novel_id, related_episode_id, trigger_type, created_at

## 6. Screens & Design References Mapping
All screen designs reside in `stitch_abr_premium_urdu_reader/`:
- **Admin Panel:**
  - Login: `abr_admin_login/screen.png` (or admin shell login)
  - Dashboard: `abr_admin_dashboard/screen.png`
  - Novel Management: `abr_admin_novel_management/screen.png`
  - Episode Management: `abr_admin_episode_management/screen.png`
- **Mobile Reader App:**
  - Splash Screen: `abr_splash_screen/screen.png`
  - Name Prompt: `abr_name_prompt/screen.png`
  - Home Screen: `abr_home_dark/screen.png`
  - Novel Details: `abr_novel_details/screen.png`
  - Episodes List: `abr_episodes_list/screen.png`
  - Reading Screen (Dark & Light): `abr_reading_dark/screen.png`, `abr_reading_light/screen.png`
  - Search Screen: `abr_search/screen.png`
  - Favorites Screen: `abr_favorites/screen.png`
  - Profile / My Activity: `abr_profile_my_activity/screen.png`
  - Settings Screen: `abr_settings/screen.png`

## 7. Gaps & Clarifications
- Note that `stitch_abr_premium_urdu_reader/` contains the exact reference images and mockups (`screen.png` and `code.html`) for all screens specified in the PRD and instructions.
- The design references use `stitch_abr_premium_urdu_reader` as the parent folder instead of `design-reference/`, which is fully compatible with instructions.md.
- **Privacy Policy:** Added in-app Privacy Policy screen (`abr-mobile/app/privacy.tsx`), hosted web page (`abr-admin/public/privacy.html`), name-prompt policy agreement link, and data deletion in Settings (`abr-mobile/app/settings.tsx`).
- **Code Review Resolutions (Groups A–E):**
  - **Group A (Blockers):** Fixed import paths, fixed dynamic route param (`episodeId`), replaced invalid `lucide-react-native` icon exports (`ArrowLeft`/`ArrowRight`), fixed `app.json` asset paths, and integrated official ABR logo.
  - **Group B (Features):** Added "View all episodes" button on Novel Details, implemented scroll position save & restore in Reading screen, used `router.replace` for chapter navigation, added top bar header on Settings, added gold active tab icons, added missing cover image placeholder fallbacks, persisted reading font size, and added top bar theme toggle.
  - **Group C (Data Correctness & Error Handling):** Handled Supabase write errors with Urdu error messages, trimmed names and added `maxLength={40}`, used `.maybeSingle()` for optional lookups, fixed `onConflict` comma-space strings, and secured device ID with `Crypto.randomUUID()`.
  - **Group D (First-Launch RTL):** Added first-launch reload mechanism using `expo-updates` to ensure RTL layout applies immediately on fresh install.
  - **Group E (Security Hardening):** Configured Supabase `x-device-id` header injection in `supabase.ts` and updated `schema.sql` RLS policies and `novel_rating_summaries` view to scope user data to device ID.
  - Superseded in December 2026: direction now follows the language setting, with no reload.
- **December 2026 audit:** See `AUDIT.md` for the full list of problems fixed and what remains. It also added `abr-website`, the landing page from the PRD.
