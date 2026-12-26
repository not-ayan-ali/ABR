# ABR audit, 24 December 2026

Compared the code with `README.md`, the PRD and `instructions.md`. The plan marked every step as done, but the mobile app could not be built and the admin panel had no styling.

## Problems found and fixed

### Stopped the project from working
| # | Where | Problem |
|---|---|---|
| 1 | Mobile | Could not be built at all: `expo-crypto` was used but never installed. |
| 2 | Mobile | The Privacy Policy screen crashed when opened. |
| 3 | Admin | No styling loaded, because Tailwind was never connected to the build. Some colour names also did not exist. |
| 4 | Admin | The Netlify settings made the build skip its own tools, so deployment would fail. |
| 5 | Mobile | An EAS release build would close on launch, because nothing gave it the Supabase values. The steps are now in the README. |

### Security
| # | Problem | Fix |
|---|---|---|
| 6 | **Any signed-in account had full admin rights.** Supabase allows public sign-ups by default, so a stranger could have edited or deleted every novel. | Only accounts in a new `admins` table have rights. |
| 7 | Cover uploads accepted any file type and size. | JPEG, PNG and WebP up to 5 MB, enforced by the storage bucket. |
| 8 | No limits on the names, progress values or IDs written by the app. | The database checks them. |
| 9 | Search text could break or alter the database filter. | It is quoted and escaped. |
| 10 | The admin site sent no security headers. | Content Security Policy, HSTS, no framing, and others. |
| 11 | Known vulnerabilities in packages (1 critical, 1 high in admin). | Admin now has none. For mobile see "Left over". |
| 12 | Android could back up the device ID and asked for permissions it did not need. | Backup is off and four permissions are blocked. |

### Wrong or lost data
| # | Problem |
|---|---|
| 13 | The average rating only counted the reader's own rating. |
| 14 | Reopening an episode and leaving could reset its progress to 0%. |
| 15 | Short episodes that fit on one screen were never marked as read. |
| 16 | Editing a published episode changed its publish date. |
| 17 | Dashboard totals stopped at 1,000 rows, and the 7-day chart included older reads. |
| 18 | The episode text alignment buttons did nothing after saving. |
| 19 | If saving the name failed on first launch, it was skipped next time without ever reaching the server. |
| 20 | On first launch, two device IDs could be created, splitting a reader's data. |

### Reader experience
| # | Problem |
|---|---|
| 21 | Much of the text was coded to align left in the right-to-left layout. |
| 22 | Buttons, tabs and card titles used a font with no Urdu letters. |
| 23 | Home, Favorites and novel pages showed old data until the app was restarted. |
| 24 | Content was drawn under the phone's status bar. |
| 25 | Load failures showed as "no novels", with no way to retry. |
| 26 | The theme did not follow the phone's setting, and the status bar ignored the theme. |
| 27 | The policy showed raw `#` and `**` marks, two Hindi words, and a button to a placeholder address. |

## Missing from the PRD and now added
- Reading history and a Favorites shortcut on Profile
- Font size in Settings
- Category filter on Home and quick categories in Search
- Episode search
- Episode count on the novel page
- Figures per novel on the dashboard
- The marketing page (`abr-website`)

## Changed after the first phone test
- Urdu text was cut off on a real phone. The line height was smaller than the letters need, and Android cuts what leaves the text's box. Fixed for all text. It was still cut on phones set to larger text, because Android 14 and newer enlarges line heights less than letters. The app now applies the phone's text size itself, up to 140%.
- New look: rounded corners, start animation, blurred cover backdrops.
- English interface, onboarding (name, language, theme), guided tour, and Home on the left of the bottom bar.

- Later additions: the ABR logo and top bar, a notifications page, most read and newest novels sliding on Home, short writings, the writer's page, points and streaks, and complete books with turning pages.

## How it was checked
- Admin: production build, lint and dependency audit. Mobile: type check, Android bundle and generated Android project.
- Database: 34 access checks on a real PostgreSQL 16, plus an upgrade from the old schema with data in it.
- Both apps: walked through in a browser against a simulated backend, including offline.
- Every screen in both languages, both themes and five phone sizes, with a check that reproduces how Android cuts off text.
- Every main screen on an Android 14 emulator at 120% and 150% text size.
- **Not checked:** the redesign on a real phone, and your real Supabase project.

## Left over

**Only the owner can do these**
1. Re-run `supabase/schema.sql`, then add the writer to `admins` (README, Supabase Setup, step 4). Until then the admin panel refuses everyone.
2. Switch off public sign-ups in Supabase.
3. Deploy `abr-admin` and `abr-website`, then set `EXPO_PUBLIC_PRIVACY_POLICY_URL`.
4. Create the Expo account and build the public APK for the website (README). Google Play ($25) and the store listing come later.

**Known limits**
- The mobile build tools still have advisories with no safe fix yet. Check again when Expo updates.
- Replaced cover images stay in storage.
- Without reader accounts, extra ratings from invented device IDs cannot be fully prevented.
- Push notifications, comments and payments are outside version 1, as the PRD says.
