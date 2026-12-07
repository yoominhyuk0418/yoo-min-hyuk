import { useLayoutEffect, useRef, useState } from 'react';

const placeholders = Array.from({ length: 4 }, (_, index) => ({ alt: `갤러리 사진 ${index + 1}번 자리` }));

function Arrow({ className, label, previous = false, onClick }) {
  return (
    <button className={className} type="button" aria-label={label} onClick={onClick}>
      <span className={previous ? 'chevron chevron-left' : 'chevron'} aria-hidden="true" />
    </button>
  );
}

export default function Gallery({ photos, preview }) {
  const entries = preview && photos.length === 0 ? placeholders : photos;
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const viewer = useRef(null);
  const closeButton = useRef(null);
  const firstThumbnail = useRef(null);
  const swipeStart = useRef(null);
  const swipeCompleted = useRef(false);

  useLayoutEffect(() => {
    if (expanded) firstThumbnail.current?.focus();
  }, [expanded]);

  if (entries.length === 0) return null;

  const photo = entries[index];
  const count = `${index + 1} / ${entries.length}`;
  const hasMultiple = entries.length > 1;

  function movePhoto(step) {
    setIndex((current) => (current + step + entries.length) % entries.length);
  }

  function openViewer(nextIndex) {
    setIndex(nextIndex);
    viewer.current.showModal();
    closeButton.current.focus();
  }

  const swipeHandlers = {
    onPointerDown(event) {
      swipeCompleted.current = false;
      if (event.pointerType === 'touch' && event.isPrimary) {
        swipeStart.current = { x: event.clientX, y: event.clientY };
      }
    },
    onPointerUp(event) {
      const start = swipeStart.current;
      swipeStart.current = null;
      if (!start) return;
      const distance = event.clientX - start.x;
      const verticalDistance = event.clientY - start.y;
      if (Math.abs(distance) > 45 && Math.abs(distance) > Math.abs(verticalDistance)) {
        swipeCompleted.current = true;
        movePhoto(distance < 0 ? 1 : -1);
      }
    },
    onPointerCancel() {
      swipeStart.current = null;
    },
  };

  function moveWithArrowKeys(event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    movePhoto(event.key === 'ArrowLeft' ? -1 : 1);
  }

  return (
    <section id="gallery" className="gallery shell" aria-labelledby="gallery-title">
      <h2 id="gallery-title" className="section-title">갤러리</h2>
      <button
        id="gallery-feature"
        className={`gallery-photo gallery-feature${photo.src ? '' : ' photo-skeleton'}`}
        type="button"
        aria-haspopup="dialog"
        aria-label={`${photo.alt} 크게 보기`}
        onClick={(event) => {
          if (event.detail === 0 || !swipeCompleted.current) openViewer(index);
        }}
        {...swipeHandlers}
      >
        <img src={photo.src} alt="" width="480" height="480" loading="lazy" decoding="async" hidden={!photo.src} />
      </button>
      {hasMultiple ? (
        <>
          <div className="gallery-controls">
            <Arrow className="gallery-arrow" label="갤러리 이전 사진" previous onClick={() => movePhoto(-1)} />
            <p id="gallery-count" className="photo-count" aria-live="polite">{count}</p>
            <Arrow className="gallery-arrow" label="갤러리 다음 사진" onClick={() => movePhoto(1)} />
          </div>
          <div id="gallery-grid" className="gallery-grid" hidden={!expanded}>
            {entries.map(({ src, alt }, photoIndex) => (
              <button
                key={photoIndex}
                ref={photoIndex === 0 ? firstThumbnail : null}
                className={`gallery-photo${src ? '' : ' photo-skeleton'}`}
                type="button"
                aria-haspopup="dialog"
                aria-label={`${alt} 크게 보기`}
                onClick={() => openViewer(photoIndex)}
              >
                <img src={src} alt="" width="480" height="480" loading="lazy" decoding="async" hidden={!src} />
              </button>
            ))}
          </div>
          <button
            id="gallery-toggle"
            className="button gallery-toggle"
            type="button"
            aria-controls="gallery-grid"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? '사진 접기' : `사진 ${entries.length}장 모아보기`}
          </button>
        </>
      ) : null}

      <dialog ref={viewer} id="photo-viewer" className="photo-viewer" aria-labelledby="viewer-title" onKeyDown={moveWithArrowKeys}>
        <h2 id="viewer-title" className="visually-hidden">갤러리 사진 크게 보기</h2>
        <div className="viewer-top">
          <p id="viewer-count" className="viewer-count" aria-live="polite">{count}</p>
          <button
            ref={closeButton}
            className="viewer-button close-viewer"
            type="button"
            aria-label="사진 닫기"
            onClick={() => viewer.current.close()}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <div id="photo-stage" className={`photo-stage${photo.src ? '' : ' photo-skeleton'}`} {...swipeHandlers}>
          <img id="viewer-photo" src={photo.src} alt={photo.alt} loading="lazy" hidden={!photo.src} />
        </div>
        {hasMultiple ? (
          <div className="viewer-controls">
            <Arrow className="viewer-button" label="이전 사진" previous onClick={() => movePhoto(-1)} />
            <Arrow className="viewer-button" label="다음 사진" onClick={() => movePhoto(1)} />
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
