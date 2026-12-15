import { useLayoutEffect, useRef, useState } from 'react';

const previewCount = 3;
const placeholders = Array.from({ length: previewCount }, (_, index) => ({ alt: `갤러리 사진 ${index + 1}번 자리` }));

export default function Gallery({ photos, preview }) {
  const entries = preview && photos.length === 0 ? placeholders : photos;
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const viewer = useRef(null);
  const firstExtra = useRef(null);
  const swipeStart = useRef(null);

  useLayoutEffect(() => {
    if (expanded) firstExtra.current?.focus();
  }, [expanded]);

  if (entries.length === 0) return null;

  const photo = entries[index];
  const thumbnails = expanded ? entries : entries.slice(0, previewCount);

  function movePhoto(step) {
    setIndex((current) => (current + step + entries.length) % entries.length);
  }

  function openViewer(nextIndex) {
    setIndex(nextIndex);
    viewer.current.showModal();
  }

  function startSwipe(event) {
    if (event.pointerType === 'touch' && event.isPrimary) {
      swipeStart.current = { x: event.clientX, y: event.clientY };
    }
  }

  function endSwipe(event) {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const distance = event.clientX - start.x;
    const verticalDistance = event.clientY - start.y;
    if (Math.abs(distance) > 45 && Math.abs(distance) > Math.abs(verticalDistance)) {
      movePhoto(distance < 0 ? 1 : -1);
    }
  }

  function moveWithArrowKeys(event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    movePhoto(event.key === 'ArrowLeft' ? -1 : 1);
  }

  return (
    <section id="gallery" className="gallery" aria-labelledby="gallery-title">
      <div className="kicker" aria-hidden="true">Our moments</div>
      <h2 id="gallery-title">우리의 순간</h2>
      <div id="gallery-grid" className="collage">
        {thumbnails.map(({ src, alt }, photoIndex) => (
          <button
            key={photoIndex}
            ref={photoIndex === previewCount ? firstExtra : null}
            className={src ? undefined : 'photo'}
            type="button"
            aria-haspopup="dialog"
            aria-label={`${alt} 크게 보기`}
            onClick={() => openViewer(photoIndex)}
          >
            {src ? <img src={src} alt="" loading="lazy" decoding="async" /> : null}
          </button>
        ))}
      </div>
      {entries.length > previewCount ? (
        <button
          id="gallery-toggle"
          className="gallery-toggle"
          type="button"
          aria-controls="gallery-grid"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? '사진 접기' : `사진 ${entries.length}장 모아보기`}
        </button>
      ) : null}

      <dialog ref={viewer} id="photo-viewer" aria-label="사진 크게 보기" onKeyDown={moveWithArrowKeys}>
        <button className="close" type="button" aria-label="닫기" onClick={() => viewer.current.close()}>×</button>
        <div
          id="photo-stage"
          className={photo.src ? 'photo-stage' : 'photo-stage photo'}
          role={photo.src ? undefined : 'img'}
          aria-label={photo.src ? undefined : photo.alt}
          style={!photo.src && index === 0 ? { aspectRatio: 1.28 } : undefined}
          onPointerDown={startSwipe}
          onPointerUp={endSwipe}
          onPointerCancel={() => { swipeStart.current = null; }}
        >
          {photo.src ? <img id="viewer-photo" src={photo.src} alt={photo.alt} loading="lazy" /> : null}
        </div>
        {entries.length > 1 ? (
          <div className="dialog-controls">
            <button type="button" aria-label="이전 사진" onClick={() => movePhoto(-1)}>‹</button>
            <span id="viewer-count" aria-live="polite">{index + 1} / {entries.length}</span>
            <button type="button" aria-label="다음 사진" onClick={() => movePhoto(1)}>›</button>
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
