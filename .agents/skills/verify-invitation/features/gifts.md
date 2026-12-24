# 마음 전하실 곳

흰색 버튼의 파란 테두리는 신랑 측, 분홍 테두리는 신부 측을 나타냅니다. 각 버튼을 누르면 계좌번호를 복사할 수 있습니다.

## Sub-features

- 신랑·신부 측 팝업 열기와 닫기
- 계좌번호 복사

## How to get to it (user POV)

마음 전하실 곳에서 신랑 측 또는 신부 측 계좌번호 보기를 누릅니다. 팝업에서 원하는 계좌 옆의 복사하기를 누릅니다.

## Driving it with Playwright

Preconditions: 미리보기가 켜져 있습니다.

- `.agents/skills/verify-invitation/verify.mjs gifts`를 실행합니다. 양가의 팝업에서 각각 계좌 표시, 복사 완료 문구와 클립보드를 확인합니다. 계좌가 비어 있는 쪽은 안내 문구를 확인합니다.
- 하단 닫기 버튼, 우측 상단 닫기 버튼과 Escape 키로 팝업을 닫습니다.

## Gotchas

실제 계좌를 불러오면 화면 캡처와 접근성 스냅숏을 생략합니다.
