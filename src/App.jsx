import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Gallery from './Gallery.jsx';
import GiftAccounts from './GiftAccounts.jsx';
import Location from './Location.jsx';

const palettes = [
  { id: 'eucalyptus', label: '유칼립투스' },
  { id: 'ocean', label: '오션 블루' },
];
const familySides = [['groom', '신랑'], ['bride', '신부']];
const weekdays = ['일', '월', '화', '수', '목', '금', '토'];

function formatSchedule(value) {
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    weekday: 'long',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(date);
  const { year, month, day, weekday, dayPeriod, hour, minute } = Object.fromEntries(
    parts.map(({ type, value: part }) => [type, part]),
  );
  const monthLabel = `${year}년 ${month}월`;
  const minutes = Number(minute) ? ` ${Number(minute)}분` : '';
  const firstWeekday = new Date(Date.UTC(year, Number(month) - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const weeks = Array.from({ length: Math.ceil((firstWeekday + daysInMonth) / 7) }, (_, week) =>
    weekdays.map((_, column) => {
      const dayNumber = week * 7 + column - firstWeekday + 1;
      return dayNumber >= 1 && dayNumber <= daysInMonth ? dayNumber : null;
    }),
  );

  return {
    dateTime: `${monthLabel} ${day}일 ${weekday} ${dayPeriod} ${hour}시${minutes}`,
    monthLabel,
    weddingDay: Number(day),
    weeks,
  };
}

function PalettePicker() {
  const [palette, setPalette] = useState(() => {
    const requested = new URLSearchParams(window.location.search).get('palette');
    return palettes.find(({ id }) => id === requested)?.id ?? palettes[0].id;
  });

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.palette = palette;
    document.querySelector('meta[name="theme-color"]').content =
      getComputedStyle(root).getPropertyValue('--paper').trim();
  }, [palette]);

  function selectPalette(id) {
    setPalette(id);
    const url = new URL(window.location.href);
    url.searchParams.set('palette', id);
    window.history.replaceState(window.history.state, '', url);
  }

  return (
    <div className="palette-bar" data-preview="">
      <fieldset className="palette-picker shell">
        <legend className="visually-hidden">색상 시안</legend>
        {palettes.map(({ id, label }) => (
          <label className="palette-option" key={id}>
            <input
              className="visually-hidden"
              type="radio"
              name="palette"
              value={id}
              checked={palette === id}
              onChange={() => selectPalette(id)}
            />
            <span className="palette-label">
              <span className={`swatch swatch-${id}`} aria-hidden="true" />
              {label}
            </span>
          </label>
        ))}
      </fieldset>
    </div>
  );
}

function Cover({ wedding, dateTime }) {
  const { cover, groom, bride, venue, hall } = wedding;
  return (
    <section className="hero shell" aria-labelledby="couple-names">
      <div className="hero-media" role={cover?.src ? undefined : 'img'} aria-label={cover?.src ? undefined : '표지 사진 자리'}>
        <img
          id="cover-photo"
          src={cover?.src}
          alt={cover?.alt ?? ''}
          width="1100"
          height="1375"
          fetchPriority="high"
          hidden={!cover?.src}
        />
      </div>
      <p className="cover-announcement">저희 결혼합니다</p>
      <h1 id="couple-names" className="couple-names">
        {groom}<span className="name-dot"> · </span>{bride}
      </h1>
      <div className="hero-details">
        <p className="hero-date" data-date-time="">{dateTime}</p>
        <p><span>{venue}</span>{hall ? <span className="hero-hall">{hall}</span> : null}</p>
      </div>
    </section>
  );
}

function InvitationLetter({ wedding }) {
  const paragraphs = wedding.message.split(/\n\s*\n/).map((line) => line.trim()).filter(Boolean);
  const families = familySides
    .map(([side, label]) => ({ side, label, ...wedding.families[side] }))
    .filter(({ parents }) => parents.length || wedding.preview);

  return (
    <section id="invitation" className="invitation shell" aria-labelledby="invitation-title">
      <h2 id="invitation-title" className="section-title">초대합니다</h2>
      <div className="invitation-message" data-message="">
        {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
      </div>
      {families.length ? (
        <div className="invitation-families" data-families="">
          {families.map(({ side, label, parents, relation }) => (
            <p key={side}>
              <span className="family-parents">{parents.length ? parents.join(' · ') : `${label} 부모님 성함`}</span>
              <span className="family-relation">의 {relation} </span>
              <strong>{wedding[side]}</strong>
            </p>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function Calendar({ schedule }) {
  const { dateTime, monthLabel, weddingDay, weeks } = schedule;
  return (
    <section id="schedule" className="calendar-section shell" aria-labelledby="calendar-title">
      <h2 id="calendar-title" className="section-title">예식 일정</h2>
      <p className="calendar-time" data-date-time="">{dateTime}</p>
      <table className="calendar">
        <caption><span className="visually-hidden">{monthLabel}</span></caption>
        <thead>
          <tr>{weekdays.map((day) => <th key={day} scope="col" abbr={`${day}요일`}>{day}</th>)}</tr>
        </thead>
        <tbody>
          {weeks.map((week, index) => (
            <tr key={index}>
              {week.map((day, column) => (
                <td key={weekdays[column]}>
                  {day === weddingDay ? (
                    <><span className="wedding-day">{day}</span><span className="visually-hidden"> 예식일</span></>
                  ) : day}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Closing({ wedding, copyText }) {
  async function shareInvitation() {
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
  }

  return (
    <footer className="site-footer shell">
      <div className="closing">
        <p className="closing-message" data-closing="">{wedding.closing}</p>
        <p className="closing-signature">{wedding.groom} · {wedding.bride} 드림</p>
        <button className="button button-primary share-button" type="button" onClick={shareInvitation}>
          청첩장 공유하기
        </button>
      </div>
    </footer>
  );
}

export default function App({ wedding }) {
  const schedule = formatSchedule(wedding.date);
  const [notice, setNotice] = useState('');
  const noticeTimer = useRef(null);
  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  async function copyText(value, confirmation) {
    try {
      await navigator.clipboard.writeText(value);
      clearTimeout(noticeTimer.current);
      setNotice(confirmation);
      noticeTimer.current = setTimeout(() => setNotice(''), 2500);
    } catch {
      window.prompt('아래 내용을 복사해 주세요.', value);
    }
  }

  return (
    <>
      {wedding.preview ? <PalettePicker /> : null}
      <main>
        <Cover wedding={wedding} dateTime={schedule.dateTime} />
        <InvitationLetter wedding={wedding} />
        <Location wedding={wedding} copyText={copyText} />
        <Calendar schedule={schedule} />
        <GiftAccounts preview={wedding.preview} message={wedding.giftMessage} copyText={copyText} />
        <Gallery photos={wedding.photos} preview={wedding.preview} />
      </main>
      <Closing wedding={wedding} copyText={copyText} />
      <p className="notice" role="status" aria-live="polite">{notice}</p>
    </>
  );
}
