// tools/welcome-coupon.html 을 이미지로 찍는다 → assets/img/event/welcome-coupon.jpg
// 사용: node tools/render-coupon.mjs   (Playwright 필요: npm i -D playwright 또는 전역 설치)
import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1600, height: 1400 } });
await p.goto('file://' + path.join(root, 'tools/welcome-coupon.html'));
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(500);
await p.screenshot({ path: path.join(root, 'assets/img/event/welcome-coupon.jpg'), type: 'jpeg', quality: 88 });
// 소식 카드용 — 제목 없이 쿠폰만
await p.evaluate(() => document.documentElement.classList.add('card'));
await p.waitForTimeout(200);
await p.screenshot({ path: path.join(root, 'assets/img/event/welcome-coupon-card.jpg'), type: 'jpeg', quality: 88 });
await b.close();
console.log('assets/img/event/welcome-coupon.jpg, welcome-coupon-card.jpg');
