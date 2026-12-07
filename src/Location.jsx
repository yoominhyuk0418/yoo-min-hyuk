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
    <section id="location" className="location shell" aria-labelledby="location-title">
      <h2 id="location-title" className="section-title">오시는 길</h2>
      <p className="venue-name">{venue}</p>
      {hall ? <p className="venue-hall">{hall}</p> : null}
      <div className="venue-address">
        <span data-address="">{address}</span>
        <button className="address-copy" type="button" onClick={() => copyText(address, '주소를 복사했습니다.')}>
          주소 복사
        </button>
      </div>
      {links.map ? <iframe id="venue-map" className="venue-map" title="예식장 위치 지도" loading="lazy" src={links.map} /> : null}
      <div className="venue-actions" role="group" aria-label="지도 앱으로 길 찾기">
        {links.tmap ? <a className="button" href={links.tmap}>티맵</a> : null}
        <a
          className="button"
          href={links.kakao}
          target="_blank"
          rel="noopener noreferrer"
          aria-describedby={kakaoNavi ? undefined : 'kakao-navigation-note'}
          onClick={startKakaoNavi}
        >
          카카오내비
        </a>
        <a className="button" href={links.naver} target="_blank" rel="noopener noreferrer">네이버지도</a>
      </div>
      {kakaoNavi ? null : (
        <p className="navigation-note" id="kakao-navigation-note">카카오내비 연결 전에는 카카오맵 길찾기로 열립니다.</p>
      )}
      {details.length ? (
        <div className="travel-details">
          {details.map(([label, text]) => (
            <div className="travel-detail" key={label}>
              <h3>{label}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
