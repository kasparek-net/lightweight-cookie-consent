// English screenshots for the WordPress.org plugin page (.wordpress-org/screenshot-N.png).
// Usage: PW=/path/to/node_modules/playwright WP=/path/to/wp node tests/shots.mjs <baseUrl> <outDir>
import { execFileSync } from 'node:child_process';

const pw = (await import(process.env.PW + '/index.js')).default;
const B = (process.argv[2] || 'http://localhost:8081').replace(/\/$/, '');
const OUT = process.argv[3];
const WP = process.env.WP;
const wp = (...args) => execFileSync(WP, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

const before = { lang: wp('option', 'get', 'WPLANG'), name: wp('option', 'get', 'blogname') };
wp('option', 'update', 'WPLANG', '');
wp('option', 'update', 'blogname', 'Example Store');
wp('plugin', 'activate', 'lightweight-cookie-consent');
try { wp('option', 'delete', 'leancc_settings'); } catch (e) {}

// The test site's demo content is Czech; swap the visible demo texts so the shots read as English.
const DEMO = {
	'Košík': 'Cart', 'Můj účet': 'My account', 'Obchod': 'Shop', 'Pokladna': 'Checkout', 'Zkušební stránka': 'Sample page',
	'Ahoj všichni!': 'Hello world!', '13. 11. 2026': 'November 13, 2026',
	'Vítejte ve WordPressu. Toto je váš první příspěvek. Můžete ho upravit, nebo smazat a postupně pak začít s tvorbou vlastního webu.':
		'Welcome to WordPress. This is your first post. Edit or delete it, then start writing!',
};
const en = (page) => page.evaluate((map) => {
	const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
	for (let n = w.nextNode(); n; n = w.nextNode()) {
		const t = n.nodeValue.trim();
		if (map[t]) n.nodeValue = n.nodeValue.replace(t, map[t]);
	}
}, DEMO);

const browser = await pw.chromium.launch();
try {
	const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
	let page = await desktop.newPage();
	await page.goto(B + '/', { waitUntil: 'networkidle' });
	await page.locator('#leancc').waitFor({ state: 'visible' });
	await en(page);
	await page.screenshot({ path: `${OUT}/screenshot-1.png` });

	await page.click('#leancc-settings');
	await page.locator('#leancc-cats').waitFor({ state: 'visible' });
	await page.screenshot({ path: `${OUT}/screenshot-2.png` });

	const mobile = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 3, isMobile: true });
	const m = await mobile.newPage();
	await m.goto(B + '/', { waitUntil: 'networkidle' });
	await m.locator('#leancc').waitFor({ state: 'visible' });
	await en(m);
	await m.screenshot({ path: `${OUT}/screenshot-3.png` });

	page = await desktop.newPage();
	await page.goto(B + '/wp-login.php');
	await page.fill('#user_login', 'admin');
	await page.fill('#user_pass', 'admin');
	await page.click('#wp-submit');
	await page.waitForURL(/wp-admin/);
	await page.goto(B + '/wp-admin/options-general.php?page=lightweight-cookie-consent');
	await page.addStyleTag({ content: '.update-nag, .notice, #wpfooter { display: none !important; }' });
	await page.locator('#wpbody-content').screenshot({ path: `${OUT}/screenshot-4.png` });
	console.log('ok');
} finally {
	await browser.close();
	wp('option', 'update', 'WPLANG', before.lang);
	wp('option', 'update', 'blogname', before.name);
	wp('plugin', 'deactivate', 'lightweight-cookie-consent');
}
