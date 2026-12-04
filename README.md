# 모바일 청첩장

유칼립투스와 오션 블루를 비교할 수 있는 모바일 청첩장입니다. 이름, 예식 일시, 주소, 초대 글과 사진은 `wedding.js`에서 관리합니다.

## 내용과 사진 바꾸기

- `date`에는 한국 시간 오프셋을 포함한 예식 일시를 입력합니다. 예를 들어 `2027-05-15T13:30:00+09:00`은 2027년 5월 15일 오후 1시 30분입니다. 표지의 일시와 달력의 표시가 함께 업데이트됩니다.
- 사진을 추가할 때는 `assets/photos/`에 파일을 넣고 `cover`에 `{ src: './assets/photos/cover.webp', alt: '표지 사진 설명' }`처럼 설정하세요. 갤러리의 `photos`에는 같은 형식의 항목을 원하는 순서대로 넣습니다. 시안에서 `photos`가 비어 있으면 사진 자리 20개가 표시됩니다.
- `dayNote`를 빈 문자열로 두면 예식 당일 안내가 숨겨집니다. 네이버 지도와 주소 복사는 `address`를 사용합니다.
- 실제 예식 정보와 사진을 넣은 뒤 `preview`를 `false`로 바꾸면 색상 토글과 시안 표시가 사라집니다. 저장소가 공개 상태라면 그곳에 올린 사진도 공개됩니다.

## 로컬에서 열기

```sh
python3 -m http.server 4173
```

브라우저에서 `http://localhost:4173`을 여세요.

## Vercel 배포

Vercel에서 GitHub 저장소 `yoominhyuk0418/yoo-min-hyuk`를 가져오고 **Framework Preset**을 **Other**, **Root Directory**를 저장소 루트로 지정합니다. 설치 명령과 빌드 명령은 비워 둡니다. `index.html`과 리소스를 그대로 배포합니다.

Pretendard는 SIL Open Font License로 배포됩니다. [Pretendard](https://github.com/orioncactus/pretendard) · [라이선스](assets/fonts/OFL.txt)
