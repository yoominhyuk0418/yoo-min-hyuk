import { useEffect, useRef, useState } from 'react';
import Calendar, { formatSchedule } from './Calendar.jsx';
import Gallery from './Gallery.jsx';
import GiftAccounts from './GiftAccounts.jsx';
import Location from './Location.jsx';

const familySides = [['groom', '신랑'], ['bride', '신부']];

function Cover({ wedding, schedule }) {
  const { cover, groom, bride, venue, hall } = wedding;
  return (
    <header className="cover">
      <div className="portrait">
        {cover?.src ? (
          <img id="cover-photo" className="cover-image" src={cover.src} alt={cover.alt ?? ''} fetchPriority="high" />
        ) : wedding.preview ? (
          <div className="photo" role="img" aria-label="표지 사진 자리" />
        ) : null}
        <div className="title">
          <span lang="en">Our Wedding</span>
          <time dateTime={schedule.isoDate}>{schedule.dateLabel}</time>
        </div>
      </div>
      <h1>{groom} <i>&amp;</i> {bride}</h1>
      <p className="when" data-date-time="">{schedule.dateTime}</p>
      <p className="where">{[venue, hall].filter(Boolean).join(' ')}</p>
    </header>
  );
}

function InvitationLetter({ wedding }) {
  const paragraphs = wedding.message.split(/\n\s*\n/).map((line) => line.trim()).filter(Boolean);
  const families = familySides
    .map(([side, label]) => ({ side, label, ...wedding.families[side] }))
    .filter(({ parents }) => parents.length || wedding.preview);

  return (
    <section id="invitation" className="letter" aria-labelledby="invitation-title">
      <img className="rings" width="1402" height="1122" alt="" src="/assets/rings.png" />
      <h2 id="invitation-title">초대합니다</h2>
      <div className="copy" data-message="">
        {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
      </div>
      {families.length ? (
        <div className="families" data-families="">
          {families.map(({ side, label, parents, relation, givenName }) => (
            <p key={side}>
              {parents.length ? parents.join(' · ') : `${label} 부모님 성함`} <small>의 {relation}</small> <b>{givenName ?? wedding[side]}</b>
            </p>
          ))}
        </div>
      ) : null}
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
    <footer>
      {wedding.preview && <div className="photo wide" role="img" aria-label="마무리 사진 자리" />}
      <h2 lang="en">Thank you</h2>
      <p className="copy" data-closing="">{wedding.closing}</p>
      <p className="signature">{`${wedding.groom} · ${wedding.bride} 드림`}</p>
      <button className="share" type="button" onClick={shareInvitation}>청첩장 공유하기</button>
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
      <main>
        <Cover wedding={wedding} schedule={schedule} />
        <InvitationLetter wedding={wedding} />
        <Location wedding={wedding} copyText={copyText} />
        <Calendar schedule={schedule} groom={wedding.groom} bride={wedding.bride} />
        <GiftAccounts preview={wedding.preview} message={wedding.giftMessage} copyText={copyText} />
        <Gallery photos={wedding.photos} preview={wedding.preview} />
      </main>
      <Closing wedding={wedding} copyText={copyText} />
      <div id="notice" role="status" aria-live="polite">{notice}</div>
    </>
  );
}
