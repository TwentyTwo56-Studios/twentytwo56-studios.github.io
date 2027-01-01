# TwentyTwo56 Studios website

Source and finished pages of https://twentytwo56-studios.github.io/. GitHub Pages serves the root of `main`.

The site is static: no backend, no tracking, no external resources, no dependencies. Node 20 or later is only needed to build it.

```
node build.mjs    # writes all pages into the root
node check.mjs    # checks translations, links, app-ads.txt and the sitemap
```

Never edit the generated pages (`*.html`, `sitemap.xml`, `robots.txt`, `app-ads.txt`). Change the sources, build, check and commit both.

| Source | Content |
| --- | --- |
| `src/config.json` | Provider details, languages, external links, `app-ads.txt` lines, list of apps, date of the site privacy policy |
| `src/i18n/<language>.json` | Texts used across the site |
| `src/apps/<app>/app.json` | Settings of one app |
| `src/apps/<app>/i18n/<language>.json` | Texts of one app, including its privacy policy |
| `src/apps/<app>/labels.json` | Labels of buttons in the app and in iOS. Texts refer to them as `{name}`, so that they always match |
| `assets/` | Styles, script, fonts, pictures |

## Common changes

**VAT ID or business ID assigned:** enter it as `vatId` or `businessId` in `src/config.json`. The imprint shows the entry in every language; as long as the value is `null` it shows nothing.

**App released:** enter the App Store address as `appStoreUrl` in the app's `app.json`. It replaces the "Coming soon" label.

**Privacy policy changed:** change the text in every language and update `legalDate`.

**Film behind an app's title:** set `heroVideo` in `app.json` and add `<name>-wide.mp4` (16:8.4) and `<name>-tall.mp4` (9:10) without sound to the app's pictures. The still picture stays as fallback.

**New language:** add its code to `languages` in `src/config.json` and to `LANGS` in `assets/site.js`, then add one file in each `i18n` folder and an entry in each `labels.json`. Languages written from right to left also go into `RTL` in `build.mjs`. `pt` is European and `es` is Castilian Spanish; `assets/site.js` decides which one a visitor gets.

**app-ads.txt:** copy the lines from the dashboard of the ad service into `appAds` in `src/config.json`, never from a generic list.

**New app:** create `src/apps/<app>/` like the existing one, put its pictures in `assets/<app>/` and add it to `apps` in `src/config.json`. Everything in this repository is public, so add an app only once it may be announced. `"published": false` keeps it off the site, not out of the repository.

Geologica is licensed under the SIL Open Font License, see `assets/fonts/OFL.txt`.
