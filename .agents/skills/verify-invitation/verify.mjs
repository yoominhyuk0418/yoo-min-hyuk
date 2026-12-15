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
  assert.equal((await hero.innerText()).replace(/\s+/g, ' '), `${wedding.groom} & ${wedding.bride}`);
  const coverDate = page.locator('.cover time');
  const calendarDate = page.locator('#schedule time');
  const isoDate = wedding.date.slice(0, 10);
  assert.equal(await coverDate.innerText(), isoDate.replaceAll('-', '.'));
  assert.equal(await calendarDate.innerText(), await coverDate.innerText());
  const time = await page.locator('.ceremony-time').innerText();
  assert.match(time, /[가-힣]+요일 (오전|오후) \d{1,2}시/);
  assert((await page.locator('.when').innerText()).endsWith(time));
  const calendar = page.getByRole('table');
  assert.equal(await calendar.getByRole('columnheader').count(), 7);
  const marked = calendar.getByRole('cell', { name: /예식일/ });
  assert.equal(await marked.count(), 1);
  assert.equal(await marked.locator('.wedding-day').innerText(), String(Number(isoDate.slice(-2))));
  const ceremony = Date.parse(wedding.date);
  await page.clock.setFixedTime(new Date(ceremony - 90061000));
  await page.reload({ waitUntil: 'domcontentloaded' });
  const countdown = page.getByRole('timer');
  await countdown.waitFor();
  assert.deepEqual(await countdown.locator('b').allTextContents(), ['01', '01', '01', '01']);
  await page.getByRole('img', { name: '표지 사진 자리', exact: true }).waitFor();
  await page.getByRole('img', { name: '마무리 사진 자리', exact: true }).waitFor();
  const invitation = page.getByRole('region', { name: '초대합니다', exact: true });
  assert((await invitation.locator('[data-message] p').count()) >= 2);
  await invitation.locator('[data-families]').waitFor({ state: 'visible' });
  await page.getByRole('region', { name: '마음 전하실 곳' }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  const sections = page.locator('main > section');
  assert.deepEqual(await sections.evaluateAll((items) => items.map((item) => item.id)), [
    'invitation', 'location', 'schedule', 'gifts', 'gallery',
  ]);
  const illustrations = page.locator('.rings, .envelope');
  assert.equal(await illustrations.count(), 2);
  await illustrations.evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
  const heights = await page.locator('header, main > section, footer').evaluateAll((items) =>
    items.map((item) => item.offsetHeight)
  );
  assert.equal(heights.length, 7);
  assert.equal(new Set(heights).size, 1, `섹션 높이: ${heights}`);

  for (const query of ['', '?palette=eucalyptus']) {
    if (query) await page.goto(new URL(query, page.url()).href, { waitUntil: 'domcontentloaded' });
    await hero.waitFor();
    assert.equal(await page.getByRole('group', { name: '색상 시안' }).count(), 0);
    assert.equal(await page.locator('body').evaluate((body) => getComputedStyle(body).backgroundColor), 'rgb(248, 250, 251)');
    assert.equal(await marked.locator('.wedding-day').evaluate((day) => getComputedStyle(day, '::before').backgroundColor), 'rgb(237, 199, 201)');
    assert.equal(await page.locator('meta[name="theme-color"]').getAttribute('content'), '#f8fafb');
    assert(await page.evaluate(() => document.documentElement.scrollWidth === window.innerWidth));
  }
  await snapshot(page, `표지-${width}-오션블루`);
  log(`통과: ${width}px 기본 주소와 이전 시안 주소의 오션 블루, 예식 일시, 달력, 초대 글`);
}

async function gallery(page) {
  const photos = page.locator('#gallery-grid').getByRole('button');
  assert.equal(await photos.count(), 3);
  assert.equal(await page.locator('#gallery-grid img[src]').count(), 0);
  await photos.first().tap();
  const viewer = page.getByRole('dialog', { name: '사진 크게 보기' });
  await viewer.waitFor();
  const count = viewer.locator('#viewer-count');
  assert.equal(await count.innerText(), '1 / 3');
  await page.keyboard.press('ArrowRight');
  assert.equal(await count.innerText(), '2 / 3');
  await viewer.getByRole('button', { name: '이전 사진' }).tap();
  assert.equal(await count.innerText(), '1 / 3');
  await page.keyboard.press('Escape');
  await viewer.waitFor({ state: 'hidden' });
  await photos.last().tap();
  assert.equal(await count.innerText(), '3 / 3');
  await viewer.getByRole('button', { name: '다음 사진' }).tap();
  assert.equal(await count.innerText(), '1 / 3');
  await snapshot(page, '갤러리-사진-크게-보기', viewer);
  await viewer.getByRole('button', { name: '닫기' }).tap();
  await viewer.waitFor({ state: 'hidden' });
  log('통과: 갤러리 사진 확대, 앞뒤 이동, 순환과 닫기');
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
  const kakao = new URL(await directions.getByRole('link', { name: /카카오(맵|내비)/ }).getAttribute('href'));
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
    const summary = directions.getByText(name, { exact: true });
    assert.equal(await summary.isVisible(), Boolean(text));
    if (text) {
      await summary.tap();
      for (const line of text.split('\n')) {
        assert(await directions.getByText(line, { exact: true }).isVisible());
      }
      await summary.tap();
    }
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
      await page.getByRole('heading', { level: 1 }).waitFor();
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
