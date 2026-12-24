import useCopyText from './useCopyText.js';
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
      <span className="rings" aria-hidden="true" />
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

export default function App({ wedding }) {
  const schedule = formatSchedule(wedding.date);
  const { copied, copyText } = useCopyText();
  const notice = copied === wedding.address ? '주소를 복사했습니다.' : '청첩장 링크를 복사했습니다.';

  async function shareInvitation() {
    const url = document.querySelector('meta[property="og:url"]').content;
    if (navigator.share) {
      const title = document.querySelector('meta[property="og:title"]').content;
      const text = document.querySelector('meta[property="og:description"]').content;
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    await copyText(url);
  }

  return (
    <>
      <main>
        <Cover wedding={wedding} schedule={schedule} />
        <InvitationLetter wedding={wedding} />
        <Calendar
          schedule={schedule}
          groom={wedding.families.groom.givenName ?? wedding.groom}
          bride={wedding.families.bride.givenName ?? wedding.bride}
        />
        <Location wedding={wedding} copyText={copyText} />
        <GiftAccounts preview={wedding.preview} message={wedding.giftMessage} />
        <Gallery photos={wedding.photos} preview={wedding.preview} />
        {wedding.end?.src && (
          <figure className="end-photo">
            <img
              src={wedding.end.src}
              alt={wedding.end.alt ?? ''}
              width="1200"
              height="1800"
              loading="lazy"
            />
            {wedding.end.caption && <figcaption lang="en">{wedding.end.caption}</figcaption>}
          </figure>
        )}
      </main>
      <button type="button" className="share-invitation" aria-label="청첩장 공유하기" title="청첩장 공유하기" onClick={shareInvitation}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 15V2m-4 4 4-4 4 4M7 10H5a1 1 0 0 0-1 1v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a1 1 0 0 0-1-1h-2"/>
        </svg>
      </button>
      <div id="notice" role="status" aria-live="polite">{copied && notice}</div>
    </>
  );
}
