=== Nibbly Cookie Consent ===
Contributors: jakubkasparek
Tags: cookie consent, consent mode, gdpr, cookie banner, cookies
Requires at least: 6.0
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 1.2.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

A lightweight cookie consent bar with Google Consent Mode v2, Meta Pixel consent and WP Consent API. No external requests, safe with page caching.

== Description ==

Nibbly Cookie Consent shows a cookie bar to every visitor who has not chosen yet and keeps analytics and marketing tools switched off until the visitor agrees. It is one small inline script and one small inline style: no external requests, no library, no database writes on the front end.

The visitor's choice is read in the browser, never in PHP, so the HTML is the same for everyone and the plugin is safe with any page cache.

= What it does =

* **Google Consent Mode v2** – prints the default (denied) state before anything else in the page head and sends an update after the choice. Works with gtag.js and Google Tag Manager.
* **Meta Pixel** – calls `fbq('consent', 'grant' | 'revoke')`.
* **WP Consent API** – registers as a consent tool and sets the categories, so plugins such as Site Kit follow the choice.
* **Three categories** – necessary (always on), analytics and marketing, with Accept all, Reject and a settings panel.
* **Withdrawing consent** – removes the `_ga`, `_gid`, `_fbp`, `_fbc` and `_gcl_` cookies that were already stored.
* **Change of mind** – an optional small round button, or any link pointing to `#cookie-settings`, reopens the settings.
* **Blocking other scripts** – `<script type="text/plain" data-consent="marketing">…</script>` runs only after consent.
* **Your texts and colours** – every text on the bar, the button colours and how long the choice is remembered can be changed in Settings → Cookie consent. All fields are prefilled.
* **Accessible and responsive** – keyboard friendly, 44 px buttons, fits small screens.

= For developers =

* `window.leanccConsent` – the current choice (`{ analytics, marketing, ts }`) or `null`.
* `leancc:consent` – DOM event on `document` fired on every change.
* `leancc_consent_update` – dataLayer event with `leancc_analytics` and `leancc_marketing`.
* CSS variables `--lcbg`, `--lcfg` and `--lcline` on `.leancc` let a theme restyle the bar, for example for dark mode.

= What it does not do =

The plugin does not scan your site for cookies and does not keep a log of consents. It does not load Google or Meta scripts itself; it only tells the ones you already use whether they may store data.

== Installation ==

1. Install and activate the plugin.
2. Go to Settings → Cookie consent, check the texts and choose your privacy policy page.
3. Use “Show the bar on the site” to preview it.

If you use Google Tag Manager or gtag.js in your theme's header, make sure it is printed inside `wp_head()` or after it, so the default consent state comes first.

== Frequently Asked Questions ==

= Does it work with page caching? =

Yes. The stored choice is read by JavaScript in the browser, so cached pages are identical for all visitors.

= Does it contact any external service? =

No. The plugin makes no external requests and stores nothing outside the visitor's browser.

= Where is the choice stored? =

In a first-party cookie named `leancc`, for 180 days by default.

= How do I add a “Cookie settings” link to the footer? =

Add a custom link pointing to `#cookie-settings` to any menu, or give any element the `data-leancc-open` attribute.

= The bar appears late on my site =

Plugins that delay JavaScript until the first interaction also delay the bar. Exclude the scripts with the IDs `leancc-default` and `leancc-js` from the delay.

== Screenshots ==

1. The cookie bar on the front end.
2. The settings panel with the three categories.
3. The bar on a phone.
4. Settings → Cookie consent: every text, the colours and the behaviour.

== Changelog ==

= 1.2.0 =
* Renamed to Nibbly Cookie Consent. Settings and saved choices are kept.
* Translations now come from WordPress.org language packs.

= 1.1.1 =
* The default button colour is now a warm brown. Sites with saved settings keep their colour.

= 1.1.0 =
* Scripts and styles are printed with the WordPress script and style API.

= 1.0.2 =
* Surface colours exposed as CSS variables for theme dark modes.

= 1.0.1 =
* Initial version.
