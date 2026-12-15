---
name: verify-invitation
description: 모바일 청첩장의 한글 문구, 오션 블루 색상, 사진 갤러리, 오시는 길과 공유를 로컬 브라우저에서 검증합니다.
---

# 모바일 청첩장 검증

공개 사이트와 동일한 정적 파일을 격리된 로컬 Chromium에서 엽니다. 먼저 [기능 목록](features/README.md)에서 변경한 화면을 찾습니다.

## Launch

저장소 루트에서 Python 3, Git, Node.js 22.12 이상과 npm을 사용합니다. `npm ci`로 청첩장 의존성을 설치한 뒤 검증 전용 임시 디렉터리에 Playwright를 설치합니다.

```sh
export INVITATION_VERIFY_DEPS="$(mktemp -d)"
npm install --prefix "$INVITATION_VERIFY_DEPS" --no-package-lock --no-save --no-audit --no-fund playwright@1.65.2
PLAYWRIGHT_SKIP_BROWSER_GC=1 npm exec --prefix "$INVITATION_VERIFY_DEPS" -- playwright install chromium
```

검증 스크립트는 실행할 때마다 React 앱을 임시 디렉터리에 빌드하고 루프백 포트에서 결과물을 엽니다. `준비:` 메시지에는 시험 중인 주소가 표시됩니다. `wedding.js`에서 미리보기가 켜져 있고 표지와 갤러리 사진이 비어 있는 작업 트리에서 실행합니다.

## Doctor

```sh
.agents/skills/verify-invitation/verify.mjs doctor
```

서버가 현재 작업 트리에서 빌드한 청첩장 문서와 React 모듈을 반환하는지 확인합니다. 실행한 커밋과 작업 트리 상태가 기록됩니다.

## Drive

```sh
.agents/skills/verify-invitation/verify.mjs all
```

`all` 대신 `cover`, `gallery`, `location`, `closing`을 지정해 필요한 화면만 확인합니다. 색상은 360픽셀과 390픽셀에서 검증합니다. 실제 기기의 지도 앱 전환과 운영체제 공유창은 별도 기기에서 확인합니다.

## Evidence

실행 시 `증거:`에 안내된 임시 디렉터리에 검증 결과와 서버 로그를 남깁니다. 계좌가 입력되지 않은 시안에서는 접근성 스냅숏과 화면 캡처도 남깁니다. 주소, 계좌번호, 링크를 복사한 뒤 브라우저 클립보드 값을 읽어 설정과 비교합니다. 외부 프레임이나 실제 기기에서 덜 검증한 동작은 별도로 보고합니다.

## Cleanup

스크립트가 종료될 때 이번 실행에서 만든 브라우저와 서버를 닫고 임시 빌드를 삭제합니다. `증거:` 디렉터리는 검토용으로 남습니다. 작업 중 만든 Playwright 임시 디렉터리를 더 사용하지 않는다면 삭제합니다.

```sh
rm -r "${INVITATION_VERIFY_DEPS:?}"
unset INVITATION_VERIFY_DEPS
```
