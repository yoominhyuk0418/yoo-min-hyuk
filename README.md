# 모바일 청첩장

React와 Vite로 만든 오션 블루 색상의 모바일 청첩장입니다. 예식 정보, 초대 글, 가족 이름, 사진과 길 안내는 `wedding.js`에서 관리합니다.

## 내용과 사진 바꾸기

- `groom`, `bride`, `date`, `venue`, `hall`을 실제 정보로 바꾸세요. `date`는 `2027-05-15T13:30:00+09:00`처럼 한국 시간 오프셋을 포함합니다. 표지의 날짜와 달력이 함께 바뀝니다.
- 초대 글은 `message`, 가족 이름과 관계는 `families`에 적습니다. 가족별 `parents`에 부모님 성함을 순서대로 입력하고 `givenName`에 성을 뺀 신랑 또는 신부의 이름을 적습니다. 달력 아래에도 이 이름을 표시합니다. 빈 줄로 초대 글의 문단을 나눌 수 있습니다.
- `public/assets/photos/`의 `open.jpeg`는 표지, `end.jpeg`는 마지막 사진, `og.jpeg`는 링크 공유용입니다. `npm run build`는 원본을 보존하고 배포용 사진만 압축합니다. 공유 이미지는 1200×630으로 잘리므로 사진을 바꾸면 `dist/assets/photos/og.jpg`에서 구도를 확인하세요. 원본 세 장은 Git에서 제외합니다. 사진을 교체할 때는 빌드한 `dist/assets/photos/`의 해당 `.jpg` 파일을 `public/assets/photos/`로 복사해 커밋하세요. 원본이 없는 배포 환경에서는 이 사본을 사용합니다.
- 링크 공유 제목, 문구, 도메인과 사진 주소는 `index.html`에 있습니다. 예식 정보가 바뀌면 함께 수정하세요.
- 표지와 마지막 사진의 설명은 `wedding.js`의 `cover`와 `end`에서 수정합니다. 갤러리의 `photos`에는 같은 형식으로 순서대로 넣습니다. 처음 세 장은 한 장을 크게, 두 장을 나란히 배치합니다. 네 장부터는 모아보기 버튼이 표시됩니다. 사진을 넣기 전까지 시안에는 사진 자리가 표시됩니다.
- `address`는 주소 복사에, `venue`는 네이버지도 검색에, `coordinates`의 위도·경도는 티맵과 카카오 길찾기에 사용합니다. 예식장을 바꾸면 주소와 좌표를 수정하고 네이버지도에서 새 위치의 이미지를 내려받으세요. 이미지를 `public/assets/`에 넣고 `mapImage`에 `/assets/`로 시작하는 경로를 적으세요. `mapImage`를 비우면 지도 미리보기가 숨겨집니다.
- `transit`, `parking`, `dayNote`에는 각각 대중교통, 주차, 당일 안내를 적습니다. 빈 항목은 숨겨집니다.
- 카카오내비 앱으로 바로 안내하려면 [카카오디벨로퍼스](https://developers.kakao.com/docs/ko/kakaonavi/js)에 청첩장 도메인을 등록하고 `kakaoJavaScriptKey`에 해당 앱의 JavaScript 키를 입력하세요. 키가 비어 있으면 버튼은 카카오맵 길찾기를 엽니다. 티맵 길 안내는 설치된 티맵 앱에서 열립니다.
- 축의금 안내는 로컬에서 `gift-accounts.json`에 저장합니다. 최상위 키는 `groom`과 `bride`이고 각 항목은 `{ role, holder, bank, number }` 형식입니다. `role`은 생략할 수 있습니다. 두 목록이 비어 있으면 최종 청첩장에서 해당 섹션이 숨겨집니다.
- 내용을 모두 확인하고 `preview`를 `false`로 바꾸면 빈 갤러리와 시안용 문구가 숨겨집니다. 저장소가 공개 상태라면 올린 사진과 입력한 정보도 공개됩니다.

## 로컬에서 열기

```sh
npm ci
npm run dev
```

Node.js 22.12 이상이 필요합니다. 개발 서버가 표시하는 로컬 주소를 브라우저에서 여세요. 배포용 파일은 `npm run build`로 `dist/`에 생성합니다.

## Vercel 배포

Vercel에서 GitHub 저장소 `yoominhyuk0418/yoo-min-hyuk`를 가져오고 **Framework Preset**을 **Other**, **Root Directory**를 저장소 루트로 지정합니다. 빌드 명령과 출력 폴더는 `vercel.json`에서 설정합니다. 실제 계좌 안내를 표시하려면 `gift-accounts.json`과 같은 형식의 JSON을 Vercel 프로덕션 환경 변수 `WEDDING_GIFT_ACCOUNTS`에 등록합니다. 해당 파일은 Git에서 제외되며, 배포된 청첩장에서는 하객이 계좌번호를 볼 수 있습니다.

글꼴은 SIL Open Font License로 배포됩니다. [나눔명조](public/assets/fonts/nanum-myeongjo-OFL.txt) · [Cormorant Garamond](public/assets/fonts/cormorant-garamond-OFL.txt) · [Pinyon Script](public/assets/fonts/pinyon-script-OFL.txt) · [Pretendard](https://github.com/orioncactus/pretendard) · [라이선스](public/assets/fonts/OFL.txt)
