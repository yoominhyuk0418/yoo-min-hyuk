import { useEffect, useState } from 'react';

function mapLinks(venue, address, coordinates) {
  const addressQuery = encodeURIComponent(address);
  const naver = `https://map.naver.com/p/search/${encodeURIComponent(venue)}`;
  if (!coordinates) return { naver, kakao: `https://map.kakao.com/link/search/${addressQuery}` };

  const { latitude, longitude } = coordinates;
  const map = new URL('https://www.openstreetmap.org/export/embed.html');
  const bounds = [longitude - 0.0024, latitude - 0.0016, longitude + 0.0024, latitude + 0.0016];
  map.searchParams.set('bbox', bounds.map((coordinate) => coordinate.toFixed(6)).join(','));
  map.searchParams.set('layer', 'mapnik');
  map.searchParams.set('marker', `${latitude},${longitude}`);
  return {
    map: map.href,
    naver,
    tmap: `tmap://route?goalname=${addressQuery}&goalx=${longitude}&goaly=${latitude}`,
    kakao: `https://map.kakao.com/link/to/${addressQuery},${latitude},${longitude}`,
  };
}

export default function Location({ wedding, copyText }) {
  const { venue, hall, address, coordinates, kakaoJavaScriptKey, transit, parking, dayNote } = wedding;
  const links = mapLinks(venue, address, coordinates);
  const [kakaoNavi, setKakaoNavi] = useState(false);
  const naviKey = coordinates ? kakaoJavaScriptKey : null;

  useEffect(() => {
    if (!naviKey) return;
    const script = document.createElement('script');
    script.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js';
    script.integrity = 'sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj';
    script.crossOrigin = 'anonymous';
    script.onload = () => {
      try {
        if (!window.Kakao.isInitialized()) window.Kakao.init(naviKey);
        setKakaoNavi(true);
      } catch {
        setKakaoNavi(false);
      }
    };
    document.head.append(script);
    return () => {
      script.onload = null;
      script.remove();
    };
  }, [naviKey]);

  function startKakaoNavi(event) {
    if (!kakaoNavi || !coordinates) return;
    try {
      window.Kakao.Navi.start({
        name: venue,
        x: coordinates.longitude,
        y: coordinates.latitude,
        coordType: 'wgs84',
      });
      event.preventDefault();
    } catch {
      setKakaoNavi(false);
    }
  }

  const details = [['대중교통', transit], ['주차 안내', parking], ['예식 당일 안내', dayNote]]
    .filter(([, text]) => text);

  return (
    <section id="location" className="location" aria-labelledby="location-title">
      <div className="kicker" aria-hidden="true">Location</div>
      <h2 id="location-title">오시는 길</h2>
      <h3>{venue}{hall ? ` ${hall}` : ''}</h3>
      <div className="address">
        <span data-address="">{address}</span>
        <button id="copy" type="button" onClick={() => copyText(address)}>
          주소 복사
        </button>
      </div>
      {links.map ? (
        <div className="map">
          <iframe id="venue-map" title="예식장 위치 지도" loading="lazy" src={links.map} />
        </div>
      ) : null}
      <div className="links" role="group" aria-label="지도 앱으로 길 찾기">
        <a href={links.naver} target="_blank" rel="noopener noreferrer">네이버지도</a>
        <a href={links.kakao} target="_blank" rel="noopener noreferrer" onClick={startKakaoNavi}>
          {kakaoNavi ? '카카오내비' : '카카오맵'}
        </a>
        {links.tmap ? <a href={links.tmap}>티맵</a> : null}
      </div>
      {details.map(([label, text], index) => (
        <details className={index === 0 ? 'travel' : undefined} key={label}>
          <summary>{label}</summary>
          {text.split('\n\n').map((paragraph) => (
            <p key={paragraph}>
              {paragraph.split('\n').map((line) => <span key={line}>{line}</span>)}
            </p>
          ))}
        </details>
      ))}
    </section>
  );
}
