#!/usr/bin/env node
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { wedding } from '../../../wedding.js';

const mode = process.argv[2] ?? 'all';
const modes = ['doctor', 'cover', 'gallery', 'location', 'closing', 'all'];
assert(modes.includes(mode), `검증 항목: ${modes.join(' | ')}`);
const root = fileURLToPath(new URL('../../../', import.meta.url));
const evidence = mkdtempSync(join(tmpdir(), 'verify-invitation-'));
const accountsPath = join(root, 'gift-accounts.json');
const localAccounts = existsSync(accountsPath)
  ? JSON.parse(readFileSync(accountsPath, 'utf8'))
  : { groom: [], bride: [] };
const hasGiftAccounts = Object.values(localAccounts).some((accounts) => accounts.length > 0);
const log = (message) => {
  console.log(message);
  appendFileSync(join(evidence, 'transcript.txt'), `${message}\n`);
};
const revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const status = execFileSync('git', ['status', '--short'], { cwd: root, encoding: 'utf8' }).trimEnd();
log(`증거: ${evidence}\n작업 기준: ${revision}\n${status || '작업 트리가 깨끗합니다.'}`);

async function waitForServer(server) {
  return new Promise((accept, reject) => {
    const timeout = setTimeout(() => reject(new Error('로컬 서버가 시작되지 않았습니다.')), 5000);
    server.once('error', reject);
    server.once('exit', (code) => reject(new Error(`로컬 서버 종료: ${code}`)));
    server.stdout.on('data', (chunk) => {
      appendFileSync(join(evidence, 'server.txt'), chunk);
      const match = String(chunk).match(/port (\d+)/);
      if (match) {
        clearTimeout(timeout);
        accept(`http://127.0.0.1:${match[1]}`);
      }
    });
    server.once('close', () => clearTimeout(timeout));
  });
}

async function snapshot(page, name, locator = page.locator('body')) {
  if (hasGiftAccounts) return;
  writeFileSync(join(evidence, `${name}.aria.txt`), await locator.ariaSnapshot());
  await page.screenshot({ path: join(evidence, `${name}.png`), animations: 'disabled' });
}

async function cover(page, width) {
  const hero = page.getByRole('heading', { level: 1 });
  assert.match(await hero.innerText(), /[가-힣]+\s*·\s*[가-힣]+/);
  const dates = await page.locator('[data-date-time]').allTextContents();
  assert.equal(dates.length, 2);
  assert.equal(dates[0], dates[1]);
  const date = dates[0].match(/\d{4}년 \d{1,2}월 (\d{1,2})일 [가-힣]+요일 (오전|오후) \d{1,2}시/);
  assert(date, `예식 일시 확인: "${dates[0]}"`);
  const calendar = page.getByRole('table');
  assert.equal(await calendar.getByRole('columnheader').count(), 7);
  const marked = calendar.getByRole('cell', { name: /예식일/ });
  assert.equal(await marked.count(), 1);
  assert.match(await marked.textContent(), new RegExp(`^${date[1]}\\s*예식일$`));
  const coverPlaceholder = page.getByRole('img', { name: '표지 사진 자리', exact: true });
  await coverPlaceholder.waitFor({ state: 'visible' });
  assert.equal(await page.locator('#cover-photo').getAttribute('src'), null);
  const invitation = page.getByRole('region', { name: '초대합니다', exact: true });
  assert((await invitation.locator('[data-message] p').count()) >= 2);
  await invitation.locator('[data-families]').waitFor({ state: 'visible' });
  await page.getByRole('region', { name: '마음 전하실 곳' }).waitFor();
  assert.deepEqual(await page.getByRole('main').getByRole('heading', { level: 2 }).allTextContents(), [
    '초대합니다', '오시는 길', '예식 일정', '마음 전하실 곳', '갤러리',
  ]);

  const background = () => page.locator('body').evaluate((body) => getComputedStyle(body).backgroundColor);
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth === window.innerWidth);
  const eucalyptus = page.getByRole('radio', { name: '유칼립투스' });
  const ocean = page.getByRole('radio', { name: '오션 블루' });
  assert(await eucalyptus.isChecked());
  assert(await fits());
  const eucalyptusBackground = await background();
  await snapshot(page, `표지-${width}-유칼립투스`);
  await page.getByText('오션 블루', { exact: true }).tap();
  assert(await ocean.isChecked());
  assert.notEqual(await background(), eucalyptusBackground);
  assert(await fits());
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.palette === 'ocean');
  assert(await ocean.isChecked());
  assert.equal(new URL(page.url()).searchParams.get('palette'), 'ocean');
  await coverPlaceholder.waitFor({ state: 'visible' });
  await snapshot(page, `표지-${width}-오션블루`);
  log(`통과: ${width}px 두 색상과 새로고침, 예식 일시, 달력, 초대 글`);
}

async function gallery(page) {
  const featured = page.locator('#gallery-feature');
  const count = page.locator('#gallery-count');
  const initial = (await count.innerText()).match(/^1\s*\/\s*(\d+)$/);
  assert(initial && Number(initial[1]) >= 2);
  const total = Number(initial[1]);
  const initialLabel = await featured.getAttribute('aria-label');
  assert.match(initialLabel, /사진 1번 자리/);
  assert.equal(await featured.locator('img').getAttribute('src'), null);
  await page.getByRole('button', { name: '갤러리 다음 사진', exact: true }).tap();
  assert.notEqual(await featured.getAttribute('aria-label'), initialLabel);
  assert.equal(await count.innerText(), `2 / ${total}`);
  await page.getByRole('button', { name: '갤러리 이전 사진', exact: true }).tap();
  assert.equal(await count.innerText(), `1 / ${total}`);
  await featured.tap();
  const viewer = page.getByRole('dialog', { name: '갤러리 사진 크게 보기' });
  await viewer.waitFor({ state: 'visible' });
  await page.keyboard.press('ArrowRight');
  assert.equal(await viewer.locator('#viewer-count').innerText(), `2 / ${total}`);
  await page.keyboard.press('Escape');
  await viewer.waitFor({ state: 'hidden' });

  const toggle = page.locator('#gallery-toggle');
  await toggle.tap();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
  const thumbnails = page.locator('#gallery-grid').getByRole('button');
  assert.equal(await thumbnails.count(), total);
  assert.equal(await page.locator('#gallery-grid img[src]').count(), 0);
  await thumbnails.last().tap();
  await viewer.waitFor({ state: 'visible' });
  assert.equal(await viewer.locator('#viewer-count').innerText(), `${total} / ${total}`);
  await viewer.locator('#photo-stage.photo-skeleton').waitFor({ state: 'visible' });
  assert.equal(await viewer.locator('#viewer-photo').getAttribute('src'), null);
  await snapshot(page, '갤러리-사진-크게-보기', viewer);
  await viewer.getByRole('button', { name: '사진 닫기' }).tap();
  await toggle.tap();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  log('통과: 갤러리 앞뒤 이동, 전체 사진 펼치기와 접기, 사진 확대와 닫기');
}

async function clipboard(page, button, expected, confirmation) {
  await button.tap();
  await page.getByRole('status').getByText(confirmation, { exact: true }).waitFor();
  assert(await page.evaluate(() => navigator.clipboard.readText()) === expected, '복사한 값이 일치하지 않습니다.');
}

async function location(page) {
  const directions = page.getByRole('region', { name: '오시는 길' });
  const map = directions.locator('#venue-map');
  const mapURL = new URL(await map.getAttribute('src'));
  assert.equal(mapURL.origin, 'https://www.openstreetmap.org');
  const coordinates = mapURL.searchParams.get('marker');
  assert.match(coordinates, /^-?\d+\.\d+,-?\d+\.\d+$/);
  const [latitude, longitude] = coordinates.split(',');
  await map.scrollIntoViewIfNeeded();
  const mapFrame = await (await map.elementHandle()).contentFrame();
  assert(mapFrame);
  await mapFrame.waitForURL((url) => url.origin === mapURL.origin, { timeout: 12000 });

  const address = await directions.locator('[data-address]').innerText();
  assert.equal(address, wedding.address);
  assert.equal(coordinates, `${wedding.coordinates.latitude},${wedding.coordinates.longitude}`);
  const tmap = new URL(await directions.getByRole('link', { name: /티맵/ }).getAttribute('href'));
  const kakao = new URL(await directions.getByRole('link', { name: /카카오내비/ }).getAttribute('href'));
  const naver = new URL(await directions.getByRole('link', { name: /네이버지도/ }).getAttribute('href'));
  assert.equal(tmap.protocol, 'tmap:');
  assert.equal(tmap.host, 'route');
  assert.equal(tmap.searchParams.get('goalx'), longitude);
  assert.equal(tmap.searchParams.get('goaly'), latitude);
  assert.equal(tmap.searchParams.get('goalname'), address);
  assert.equal(kakao.origin, 'https://map.kakao.com');
  assert.equal(decodeURIComponent(kakao.pathname), `/link/to/${address},${coordinates}`);
  assert.equal(naver.origin, 'https://map.naver.com');
  assert.equal(decodeURIComponent(naver.pathname), `/p/search/${wedding.venue}`);
  for (const [name, text] of [['대중교통', wedding.transit], ['주차 안내', wedding.parking], ['예식 당일 안내', wedding.dayNote]]) {
    assert.equal(await directions.getByRole('heading', { name, exact: true }).isVisible(), Boolean(text));
  }
  await clipboard(page, directions.getByRole('button', { name: '주소 복사' }), address, '주소를 복사했습니다.');
  await directions.evaluate((section) => section.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await snapshot(page, '오시는-길-주소-복사', directions);
  log('통과: 오시는 길 지도 프레임, 세 링크의 대상, 교통 안내, 주소 복사');
}

async function closing(page) {
  const gifts = page.getByRole('region', { name: '마음 전하실 곳' });
  for (const [side, label] of [['groom', '신랑 측'], ['bride', '신부 측']]) {
    const detail = gifts.locator('details').filter({ hasText: label });
    const accounts = localAccounts[side];
    const summary = detail.locator('summary');
    await summary.tap();
    assert(await detail.evaluate((entry) => entry.open));
    assert.equal(await detail.getByRole('button').count(), accounts.length);
    if (accounts.length === 0) assert.match(await detail.innerText(), /계좌 정보/);
    for (const { role, holder, bank, number } of accounts) {
      const copy = detail.getByRole('button', { name: `${holder} 계좌번호 복사`, exact: true });
      const accountText = await copy.locator('..').innerText();
      assert(accountText.includes(role ? `${role} ${holder}` : holder), '예금주 표시가 일치하지 않습니다.');
      assert(accountText.includes(`${bank} ${number}`), '은행과 계좌번호 표시가 일치하지 않습니다.');
      await clipboard(page, copy, number, '계좌번호를 복사했습니다.');
    }
    await summary.tap();
    assert(!(await detail.evaluate((entry) => entry.open)));
  }
  const footer = page.getByRole('contentinfo');
  assert.match(await footer.locator('[data-closing]').innerText(), /[가-힣]{2}/);
  const shareURL = new URL(page.url());
  shareURL.hash = '';
  await clipboard(page, footer.getByRole('button', { name: '청첩장 공유하기' }), shareURL.href, '청첩장 링크를 복사했습니다.');
  await snapshot(page, '청첩장-링크-복사', footer);
  log('통과: 양가 계좌 안내와 복사, 마무리 글, 청첩장 링크 복사');
}

const output = mkdtempSync(join(tmpdir(), 'verify-invitation-build-'));
let server;
let browser;
try {
  const buildLog = execFileSync(process.execPath, ['scripts/build.mjs', output], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, WEDDING_GIFT_ACCOUNTS: JSON.stringify(localAccounts) },
  });
  writeFileSync(join(evidence, 'build.txt'), buildLog);
  server = spawn('python3', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1'], {
    cwd: output,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stderr.on('data', (chunk) => appendFileSync(join(evidence, 'server.txt'), chunk));
  const origin = await waitForServer(server);
  const homepage = await fetch(origin);
  assert(homepage.ok);
  const modulePath = (await homepage.text()).match(/<script type="module"[^>]* src="([^"]+)"/)?.[1];
  assert(modulePath, '청첩장 HTML에서 빌드한 React 모듈을 찾을 수 없습니다.');
  const app = await fetch(new URL(modulePath, origin));
  assert(app.ok && app.headers.get('content-type')?.includes('javascript'));
  log(`준비: ${origin}의 React 빌드와 청첩장 문서를 확인했습니다.`);

  if (mode !== 'doctor') {
    assert(process.env.INVITATION_VERIFY_DEPS, 'SKILL.md의 Launch 단계에서 INVITATION_VERIFY_DEPS를 설정하세요.');
    const require = createRequire(resolve(process.env.INVITATION_VERIFY_DEPS, 'package.json'));
    const { chromium } = require('playwright');
    browser = await chromium.launch();
    const checks = { cover, gallery, location, closing };
    const widths = mode === 'all' || mode === 'cover' ? [360, 390] : [390];
    for (const width of widths) {
      const context = await browser.newContext({
        viewport: { width, height: 844 },
        isMobile: true,
        hasTouch: true,
        locale: 'ko-KR',
        timezoneId: 'America/Los_Angeles',
        permissions: ['clipboard-read', 'clipboard-write'],
      });
      await context.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }));
      const errors = [];
      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(origin, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => document.documentElement.dataset.palette);
      if (mode === 'all') {
        await cover(page, width);
        if (width === 390) {
          for (const check of [gallery, location, closing]) await check(page);
        }
      } else {
        await checks[mode](page, width);
      }
      assert.deepEqual(errors, [], '브라우저 스크립트 오류');
      await context.close();
    }
  }
} catch (error) {
  log(error.stack);
  process.exitCode = 1;
} finally {
  try {
    await browser?.close();
  } finally {
    if (server?.pid && server.exitCode === null && server.signalCode === null) {
      const closed = once(server, 'close');
      server.kill();
      await closed;
    }
    rmSync(output, { recursive: true, force: true });
    log('브라우저와 검증용 서버를 종료했습니다.');
  }
}
