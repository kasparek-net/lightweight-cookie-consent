// Usage: PW=/path/to/node_modules/playwright node tests/e2e.mjs [baseUrl]
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright');
const base = process.argv[2] || 'http://localhost:8080/';
const shots = new URL('../.nahledy/', import.meta.url).pathname;
let fail = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : ' ' + extra)); if (!cond) fail++; };
const consent = (page, type) => page.evaluate((t) => {
	const r = [...window.dataLayer].filter((a) => a[0] === 'consent' && a[1] === t).map((a) => a[2]);
	return r[r.length - 1] || null;
}, type);

const browser = await chromium.launch();
for (const vp of [{ name: 'desktop', width: 1440, height: 900, deviceScaleFactor: 2 }, { name: 'mobile', width: 390, height: 844, deviceScaleFactor: 3 }]) {
	const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.deviceScaleFactor });
	const page = await ctx.newPage();
	const stub = () => page.evaluate(() => {
		window.__fbq = []; window.fbq = function () { window.__fbq.push([].slice.call(arguments)); };
		const s = document.createElement('script'); s.type = 'text/plain'; s.setAttribute('data-consent', 'marketing'); s.text = 'window.__unblocked=1'; document.body.appendChild(s);
	});
	const n = vp.name + ': ';

	await page.goto(base);
	ok(n + 'bar visible on first visit', await page.isVisible('#leancc'));
	ok(n + 'fab hidden on first visit', !(await page.isVisible('#leancc-fab')));
	ok(n + 'settings panel collapsed', !(await page.isVisible('#leancc-cats')));
	let d = await consent(page, 'default');
	ok(n + 'default all denied', d && d.ad_storage === 'denied' && d.analytics_storage === 'denied' && d.ad_user_data === 'denied' && d.ad_personalization === 'denied', JSON.stringify(d));
	ok(n + 'default is first dataLayer entry', await page.evaluate(() => window.dataLayer[0][0] === 'consent' && window.dataLayer[0][1] === 'default'));
	ok(n + 'no update before a choice', (await consent(page, 'update')) === null);
	ok(n + 'accept button not covered', await page.evaluate(() => { const b = document.getElementById('leancc-accept'), r = b.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b; }));
	ok(n + 'bar fits viewport', await page.evaluate(() => { const r = document.getElementById('leancc').getBoundingClientRect(); return r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
	const sizes = await page.evaluate(() => ['leancc-accept', 'leancc-reject'].map((i) => { const r = document.getElementById(i).getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
	ok(n + 'accept and reject same height', sizes[0][1] === sizes[1][1], JSON.stringify(sizes));
	await page.screenshot({ path: shots + vp.name + '-bar.png' });

	await stub();
	await page.click('#leancc-reject');
	ok(n + 'reject hides bar, shows fab', !(await page.isVisible('#leancc')) && (await page.isVisible('#leancc-fab')));
	let u = await consent(page, 'update');
	ok(n + 'reject sends denied update', u && u.ad_storage === 'denied' && u.analytics_storage === 'denied', JSON.stringify(u));
	ok(n + 'reject revokes pixel', await page.evaluate(() => JSON.stringify(window.__fbq) === '[["consent","revoke"]]'));
	ok(n + 'blocked script stays blocked', await page.evaluate(() => !window.__unblocked));
	const ck = (await ctx.cookies()).find((c) => c.name === 'leancc');
	ok(n + 'cookie stored for ~180 days', ck && Math.abs(ck.expires - Date.now() / 1000 - 180 * 86400) < 120, JSON.stringify(ck));

	await page.reload();
	ok(n + 'bar stays hidden after reload', !(await page.isVisible('#leancc')) && (await page.isVisible('#leancc-fab')));

	await page.click('#leancc-fab');
	ok(n + 'fab opens settings panel', (await page.isVisible('#leancc-cats')) && (await page.isVisible('#leancc-save')));
	ok(n + 'checkboxes reflect stored choice', !(await page.isChecked('#leancc-analytics')) && !(await page.isChecked('#leancc-marketing')));
	await page.screenshot({ path: shots + vp.name + '-settings.png' });
	await page.check('#leancc-analytics');
	await page.click('#leancc-save');
	u = await consent(page, 'update');
	ok(n + 'partial choice: analytics only', u && u.analytics_storage === 'granted' && u.ad_storage === 'denied', JSON.stringify(u));

	await page.reload();
	d = await consent(page, 'default');
	ok(n + 'returning visitor: default from cookie', d && d.analytics_storage === 'granted' && d.ad_storage === 'denied', JSON.stringify(d));
	u = await consent(page, 'update');
	ok(n + 'returning visitor: update re-sent on load', u && u.analytics_storage === 'granted', JSON.stringify(u));
	ok(n + 'dataLayer event pushed', await page.evaluate(() => window.dataLayer.some((e) => e.event === 'leancc_consent_update' && e.leancc_analytics === true && e.leancc_marketing === false)));

	await stub();
	await page.click('#leancc-fab');
	await page.click('#leancc-accept');
	u = await consent(page, 'update');
	ok(n + 'accept all grants everything', u && u.ad_storage === 'granted' && u.ad_user_data === 'granted' && u.ad_personalization === 'granted' && u.analytics_storage === 'granted', JSON.stringify(u));
	ok(n + 'accept grants pixel', await page.evaluate(() => JSON.stringify(window.__fbq) === '[["consent","grant"]]'));
	ok(n + 'blocked script runs after consent', await page.evaluate(() => window.__unblocked === 1));

	await page.evaluate(() => { document.cookie = '_ga=GA1.1.1;path=/'; document.cookie = '_fbp=fb.1.1;path=/'; document.cookie = 'keepme=1;path=/'; });
	await page.click('#leancc-fab');
	await page.click('#leancc-reject');
	const left = await page.evaluate(() => document.cookie);
	ok(n + 'withdrawal removes tracker cookies only', !/_ga=|_fbp=/.test(left) && /keepme=1/.test(left), left);

	await page.goto(base + '?leancc_preview=1');
	ok(n + 'preview link forces the bar', await page.isVisible('#leancc'));
	await ctx.close();
}
await browser.close();
console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
