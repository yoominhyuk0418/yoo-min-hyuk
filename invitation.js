import { wedding } from './wedding.js';

const select = (selector) => document.querySelector(selector);

function fill(field, value) {
  document.querySelectorAll(`[data-${field}]`).forEach((element) => {
    element.textContent = value;
  });
}

const date = new Date(wedding.date);
const dateParts = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
}).formatToParts(date);
const [year, month, day] = ['year', 'month', 'day'].map((part) => dateParts.find(({ type }) => type === part).value);
const weekday = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', weekday: 'long' }).format(date);
const time = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit', hour12: true,
}).formatToParts(date);
const getTimePart = (name) => time.find(({ type }) => type === name).value;
const minute = getTimePart('minute');
const displayTime = `${weekday} ${getTimePart('dayPeriod')} ${getTimePart('hour')}시${minute === '00' ? '' : ` ${Number(minute)}분`}`;
const displayDate = `${year}년 ${Number(month)}월 ${Number(day)}일 ${displayTime}`;
const familySides = [['groom', '신랑'], ['bride', '신부']];

document.title = `${wedding.groom} · ${wedding.bride}의 청첩장`;
fill('groom', wedding.groom);
fill('bride', wedding.bride);
fill('date-time', displayDate);
fill('calendar-month', `${year}년 ${Number(month)}월`);
fill('venue', wedding.venue);
fill('hall', wedding.hall);
fill('address', wedding.address);
fill('closing', wedding.closing);
document.querySelectorAll('[data-hall]').forEach((element) => {
  element.hidden = !wedding.hall;
});
document.querySelectorAll('[data-preview]').forEach((element) => {
  element.hidden = !wedding.preview;
});

const message = select('[data-message]');
for (const paragraph of wedding.message.split(/\n\s*\n/)) {
  if (!paragraph.trim()) continue;
  const text = document.createElement('p');
  text.textContent = paragraph.trim();
  message.append(text);
}

const families = select('[data-families]');
for (const [side, label] of familySides) {
  const { parents, relation } = wedding.families[side];
  if (parents.length === 0 && !wedding.preview) continue;

  const row = document.createElement('p');
  const parentsText = document.createElement('span');
  parentsText.className = 'family-parents';
  parentsText.textContent = parents.length ? parents.join(' · ') : `${label} 부모님 성함`;
  const relationText = document.createElement('span');
  relationText.className = 'family-relation';
  relationText.textContent = `의 ${relation} `;
  const name = document.createElement('strong');
  name.textContent = wedding[side];
  row.append(parentsText, relationText, name);
  families.append(row);
}
families.hidden = families.childElementCount === 0;

for (const [field, text] of [
  ['transit', wedding.transit],
  ['parking', wedding.parking],
  ['day-message', wedding.dayNote],
]) {
  const element = select(`[data-${field}]`);
  element.textContent = text;
  element.parentElement.hidden = !text;
}

if (wedding.preview) {
  const paletteOptions = [...document.querySelectorAll('input[name="palette"]')];
  const themeColor = select('meta[name="theme-color"]');
  const requestedPalette = new URLSearchParams(window.location.search).get('palette');
  const initialOption = paletteOptions.find((option) => option.value === requestedPalette) ?? paletteOptions[0];

  function applyPalette(palette) {
    document.documentElement.dataset.palette = palette;
    themeColor.content = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
  }

  initialOption.checked = true;
  applyPalette(initialOption.value);
  paletteOptions.forEach((option) => {
    option.addEventListener('change', () => {
      applyPalette(option.value);
      const url = new URL(window.location.href);
      url.searchParams.set('palette', option.value);
      history.replaceState(history.state, '', url);
    });
  });
}

function renderPhoto(image, photo) {
  const source = photo?.src;
  image.hidden = !source;
  image.parentElement.classList.toggle('photo-skeleton', !source);
  if (source) {
    image.src = source;
  } else {
    image.removeAttribute('src');
  }
}

const cover = select('#cover-photo');
renderPhoto(cover, wedding.cover);
cover.alt = wedding.cover?.alt ?? '';
if (cover.hidden) {
  cover.parentElement.setAttribute('role', 'img');
  cover.parentElement.setAttribute('aria-label', '표지 사진 자리');
}
const addressQuery = encodeURIComponent(wedding.address);
select('#map-link').href = `https://map.naver.com/p/search/${encodeURIComponent(wedding.venue)}`;
const mapFrame = select('#venue-map');
const tmapLink = select('#tmap-link');
const kakaoLink = select('#kakao-navi-link');
const kakaoNote = select('#kakao-navigation-note');
kakaoLink.href = `https://map.kakao.com/link/search/${addressQuery}`;
kakaoLink.setAttribute('aria-describedby', kakaoNote.id);
kakaoNote.hidden = false;
if (wedding.coordinates) {
  const { latitude, longitude } = wedding.coordinates;
  const mapUrl = new URL('https://www.openstreetmap.org/export/embed.html');
  const bounds = [longitude - 0.0024, latitude - 0.0016, longitude + 0.0024, latitude + 0.0016];
  mapUrl.searchParams.set('bbox', bounds.map((coordinate) => coordinate.toFixed(6)).join(','));
  mapUrl.searchParams.set('layer', 'mapnik');
  mapUrl.searchParams.set('marker', `${latitude},${longitude}`);
  mapFrame.src = mapUrl.href;
  tmapLink.href = `tmap://route?goalname=${addressQuery}&goalx=${longitude}&goaly=${latitude}`;
  kakaoLink.href = `https://map.kakao.com/link/to/${addressQuery},${latitude},${longitude}`;
  if (wedding.kakaoJavaScriptKey) {
    const script = document.createElement('script');
    script.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js';
    script.integrity = 'sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj';
    script.crossOrigin = 'anonymous';
    script.addEventListener('load', () => {
      try {
        window.Kakao.init(wedding.kakaoJavaScriptKey);
      } catch {
        return;
      }
      kakaoLink.removeAttribute('aria-describedby');
      kakaoNote.hidden = true;
      kakaoLink.addEventListener('click', (event) => {
        try {
          window.Kakao.Navi.start({ name: wedding.venue, x: longitude, y: latitude, coordType: 'wgs84' });
          event.preventDefault();
        } catch {
          // The link still opens Kakao Map.
        }
      });
    });
    document.head.append(script);
  }
} else {
  mapFrame.hidden = true;
  tmapLink.hidden = true;
}

const calendar = select('#calendar-days');
const firstWeekday = new Date(Date.UTC(Number(year), Number(month) - 1, 1)).getUTCDay();
const daysInMonth = new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate();
const weekCount = Math.ceil((firstWeekday + daysInMonth) / 7);

for (let week = 0; week < weekCount; week += 1) {
  const row = calendar.insertRow();
  for (let column = 0; column < 7; column += 1) {
    const dateNumber = week * 7 + column - firstWeekday + 1;
    const cell = row.insertCell();
    if (dateNumber < 1 || dateNumber > daysInMonth) continue;
    if (dateNumber === Number(day)) {
      const marker = document.createElement('span');
      marker.className = 'wedding-day';
      marker.textContent = dateNumber;
      const label = document.createElement('span');
      label.className = 'visually-hidden';
      label.textContent = ' 예식일';
      cell.append(marker, label);
    } else {
      cell.textContent = dateNumber;
    }
  }
}

const notice = select('#notice');
let noticeTimer;

function showNotice(message) {
  clearTimeout(noticeTimer);
  notice.textContent = message;
  noticeTimer = setTimeout(() => { notice.textContent = ''; }, 2500);
}

async function copyText(value, message) {
  try {
    await navigator.clipboard.writeText(value);
    showNotice(message);
  } catch {
    window.prompt('아래 내용을 복사해 주세요.', value);
  }
}

select('#copy-address').addEventListener('click', () => {
  copyText(wedding.address, '주소를 복사했습니다.');
});

async function renderGiftAccounts() {
  const data = await fetch(new URL('./gift-accounts.json', import.meta.url))
    .then((response) => response.ok ? response.json() : null)
    .catch(() => null);

  fill('gift-message', wedding.giftMessage);
  const giftAccounts = select('[data-gift-accounts]');
  for (const [side, label] of familySides) {
    const accounts = data?.[side] ?? [];
    if (accounts.length === 0 && !wedding.preview) continue;

    const details = document.createElement('details');
    details.className = 'gift-account';
    const summary = document.createElement('summary');
    summary.textContent = `${label} 측`;
    details.append(summary);
    if (accounts.length === 0) {
      const note = document.createElement('p');
      note.textContent = '계좌 정보는 추후 안내해 드리겠습니다.';
      details.append(note);
    }
    for (const { role, bank, number, holder } of accounts) {
      const entry = document.createElement('div');
      entry.className = 'gift-account-entry';
      const account = document.createElement('p');
      const name = document.createElement('strong');
      name.textContent = role ? `${role} ${holder}` : holder;
      const bankDetails = document.createElement('span');
      bankDetails.textContent = `${bank} ${number}`;
      account.append(name, bankDetails);
      const copy = document.createElement('button');
      copy.className = 'button';
      copy.type = 'button';
      copy.textContent = '복사';
      copy.setAttribute('aria-label', `${holder} 계좌번호 복사`);
      copy.addEventListener('click', () => copyText(number, '계좌번호를 복사했습니다.'));
      entry.append(account, copy);
      details.append(entry);
    }
    giftAccounts.append(details);
  }
  select('[data-gifts]').hidden = giftAccounts.childElementCount === 0;
}

renderGiftAccounts();

select('#share-invitation').addEventListener('click', async () => {
  const url = new URL(window.location.href);
  url.hash = '';
  if (navigator.share) {
    try {
      await navigator.share({ title: document.title, url: url.href });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  await copyText(url.href, '청첩장 링크를 복사했습니다.');
});

const gallery = select('#gallery-grid');
const galleryToggle = select('#gallery-toggle');
const galleryFeature = select('#gallery-feature');
const galleryPhoto = select('#gallery-photo');
const galleryCount = select('#gallery-count');
const viewer = select('#photo-viewer');
const viewerPhoto = select('#viewer-photo');
const viewerCount = select('#viewer-count');
const stage = select('#photo-stage');
const photos = wedding.preview && wedding.photos.length === 0
  ? Array.from({ length: 4 }, (_, index) => ({ alt: `갤러리 사진 ${index + 1}번 자리` }))
  : wedding.photos;
let currentPhoto = 0;

function showPhoto(index) {
  currentPhoto = (index + photos.length) % photos.length;
  const photo = photos[currentPhoto];
  const count = `${currentPhoto + 1} / ${photos.length}`;
  renderPhoto(galleryPhoto, photo);
  galleryFeature.setAttribute('aria-label', `${photo.alt} 크게 보기`);
  galleryCount.textContent = count;
  if (viewer.open) {
    renderPhoto(viewerPhoto, photo);
    viewerPhoto.alt = photo.alt;
    viewerCount.textContent = count;
  }
}

function openViewer(index) {
  viewer.showModal();
  showPhoto(index);
}

const thumbnails = photos.map((photo, index) => {
  const button = document.createElement('button');
  button.className = 'gallery-photo';
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-label', `${photo.alt} 크게 보기`);
  const image = new Image();
  image.alt = '';
  image.width = 480;
  image.height = 480;
  image.loading = 'lazy';
  image.decoding = 'async';
  button.append(image);
  renderPhoto(image, photo);
  button.addEventListener('click', () => openViewer(index));
  return button;
});

function setGalleryExpanded(expanded) {
  gallery.hidden = !expanded;
  galleryToggle.setAttribute('aria-expanded', String(expanded));
  galleryToggle.textContent = expanded ? '사진 접기' : `사진 ${thumbnails.length}장 모아보기`;
}

gallery.append(...thumbnails);
select('#gallery').hidden = thumbnails.length === 0;
galleryToggle.hidden = thumbnails.length < 2;
select('.gallery-controls').hidden = thumbnails.length < 2;
if (thumbnails.length > 0) showPhoto(0);
setGalleryExpanded(false);

galleryToggle.addEventListener('click', () => {
  const expanded = galleryToggle.getAttribute('aria-expanded') === 'true';
  setGalleryExpanded(!expanded);
  if (!expanded) thumbnails[0].focus();
});

galleryFeature.addEventListener('click', () => openViewer(currentPhoto));
select('#gallery-previous').addEventListener('click', () => showPhoto(currentPhoto - 1));
select('#gallery-next').addEventListener('click', () => showPhoto(currentPhoto + 1));
select('#close-viewer').addEventListener('click', () => viewer.close());
select('#previous-photo').addEventListener('click', () => showPhoto(currentPhoto - 1));
select('#next-photo').addEventListener('click', () => showPhoto(currentPhoto + 1));
select('.viewer-controls').hidden = thumbnails.length < 2;

viewer.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showPhoto(currentPhoto + (event.key === 'ArrowLeft' ? -1 : 1));
  }
});

for (const swipeArea of [galleryFeature, stage]) {
  let swipeStart;
  swipeArea.addEventListener('touchstart', (event) => {
    swipeStart = event.touches.length === 1 ? event.touches[0] : undefined;
  }, { passive: true });
  swipeArea.addEventListener('touchend', (event) => {
    if (!swipeStart) return;
    const dx = event.changedTouches[0].clientX - swipeStart.clientX;
    const dy = event.changedTouches[0].clientY - swipeStart.clientY;
    swipeStart = undefined;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      if (event.cancelable) event.preventDefault();
      showPhoto(currentPhoto + (dx < 0 ? 1 : -1));
    }
  }, { passive: false });
  swipeArea.addEventListener('touchcancel', () => { swipeStart = undefined; });
}
