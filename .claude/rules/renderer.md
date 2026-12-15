---
paths:
  - 'apps/desktop/src/renderer/**'
---

# 화면 (renderer)

## 폴더

- `board/`: 보드 렌더러(순수 React, electron import 금지)와 블록(`board/blocks/<종류>Block.tsx`), 계산 순수 함수(`board/<영역>.ts`)
- `editor/`: 편집 상태(`state/` reducer·실행 취소·자동 저장), 인스펙터(`inspector/`), 위젯 갤러리
- `pages/`: 세부 화면(할 일·캘린더·타이머·메모·시간표·습관·설정). 보드 창 안 전체 화면으로 전환합니다(`app/PageHost.tsx`).
- `app/`: 화면 조립, 대화창, 데이터 훅(`use*.ts`) / `ui/`: 공용 컨트롤(색 고르기, 확인 버튼, 이름 바꾸기 칸, 체크 상자)
- main 호출은 preload가 노출한 `window.api`(타입은 `shared/api.ts`)만 씁니다.

## 스타일

- 테마 팔레트는 CSS 변수로 받습니다(`app/themeVars.ts`의 `--t-text`, `--t-sub`, `--t-accent`, `--t-check`, `--t-control`, `--t-surface`, `--t-bg`). 앱 화면(타이틀바, 인스펙터, 세부 페이지)도 이 변수를 쓰고 색을 하드코딩하지 않습니다. 위험 표시는 `--ui-danger`.
- 블록 style·decor는 변환 함수(`board/style.ts`)로만 CSS가 됩니다. 원시 CSS 문자열 경로를 만들지 마세요.
- 색 고르기는 어디서나 같은 팔레트(`app/Swatches.tsx`, `ui/ColorPicker.tsx`)를 씁니다. 시간표 칸 색만 테마 톤 번호.
- 폰트는 `board/fonts.ts` 레지스트리(fontId → 번들 woff2). 미등록 ID는 기본 폰트.
- 블록은 크기(S/M/L/W)마다 레이아웃이 다릅니다. 새 블록은 크기별로 따로 그립니다. 이미지 블록은 `span`이 있으면 그 칸 수를 씁니다.

## 동작 규칙

- 대화창은 공용 틀(`app/Modal.tsx`의 `useModal`)을 씁니다. 맨 위 창만 Esc에 반응하고, 대화창이 열려 있으면 보드 편집 단축키를 막습니다.
- 한글 조합 중 Enter/Esc는 무시합니다(`e.nativeEvent.isComposing` / `e.isComposing`).
- 숫자 칸은 입력 중에 보정하지 않고 blur/Enter에서 확정합니다. 선택이 바뀌면 인스펙터 입력 상태를 초기화합니다.
- 자동 저장은 디바운스하고, 닫을 때·dispose 때 남은 저장을 flush합니다. 저장 실패 값은 버리지 않고 남겨 다시 저장할 수 있게 합니다(편집 종료·테마 전환을 막음).
- 동기화는 반영 전에 화면의 저장을 기다립니다. 비동기 저장은 `app/saveBarrier.ts`의 `trackSave`로 감싸 동기화가 기다리고 실패를 알 수 있게 합니다. 글 입력 칸에 포커스가 있으면 반영을 미루므로(`app/syncReadiness.ts`), 내용이 아닌 연결 설정 컨트롤은 `data-sync-controls` 안에 둡니다.
- 실행 취소: 드래그는 한 동작으로 묶고 히스토리 길이를 제한합니다.
- 최소 접근성: 아이콘 버튼에 `aria-label`, 표·색 고르기에 스크린리더 표기.
