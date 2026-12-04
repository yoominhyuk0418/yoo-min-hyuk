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

document.title = `${wedding.groom} · ${wedding.bride}의 청첩장`;
fill('groom', wedding.groom);
fill('bride', wedding.bride);
fill('date', `${year}. ${month}. ${day}`);
fill('time', displayTime);
fill('calendar-month', `${year}년 ${Number(month)}월`);
fill('venue', wedding.venue);
fill('address', wedding.address);
fill('message', wedding.message);
fill('day-message', wedding.dayNote);
select('[data-day-note]').hidden = !wedding.dayNote;
document.querySelectorAll('[data-preview]').forEach((element) => {
  element.hidden = !wedding.preview;
});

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
select('#map-link').href = `https://map.naver.com/p/search/${encodeURIComponent(wedding.address)}`;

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
  ? Array.from({ length: 20 }, (_, index) => ({ alt: `갤러리 사진 ${index + 1}번 자리` }))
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
