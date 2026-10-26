---
name: add-widget
description: 보드에 새 위젯(그리드 블록 종류)을 추가하거나 기존 위젯에 크기·설정을 더할 때 사용. 스키마 크기표, 렌더러, 위젯 갤러리, 인스펙터까지 고칠 곳 목록.
---

# 새 위젯(블록 종류) 추가

규칙은 `.claude/rules/data.md`(스키마), `.claude/rules/renderer.md`(화면)를 따릅니다. 예시로 가장 작은 위젯은 `clock`, 사용자 데이터를 읽는 위젯은 `habits`·`sprint`를 참고하세요.

## 스키마 (`packages/schema/src`)

1. `theme.ts`: `BLOCK_SIZES`에 크기별 칸 수(8x5 격자, 1칸 200px), 블록 유니언에 `type: z.literal('<종류>')` + `props` 스키마(`z.strictObject`).
   - 사용자 데이터를 가리키는 props(`listId`처럼)는 `Uuid.nullable()`로 두고 `null` = 자동/기본으로 정합니다. 기존 테마를 읽을 수 있게 필요하면 `.default(...)`.
2. `defaults.ts`: `defaultProps`에 기본 props.
3. `__tests__/theme.test.ts`: 허용 크기·거부 크기·props 검증 테스트.

## 렌더러 (`apps/desktop/src/renderer/src`)

4. `board/blocks/<종류>Block.tsx`: 크기(S/M/L)마다 다른 레이아웃. 색은 블록 style/팔레트 CSS 변수, 글자색은 인스펙터 "글자색"이 적용되게.
5. 계산이 있으면 `board/<종류>.ts` 순수 함수 + `board/__tests__/<종류>.test.ts`. 매 분/초 갱신은 `useMinuteClock`/`useSecondClock`(setInterval 카운트다운 금지).
6. `board/BlockView.tsx`: 렌더 분기와 `pageOf`(사용 모드에서 누르면 열 세부 페이지, 없으면 `null`).
7. `board/blockLabels.ts`: `WIDGET_LABEL`·`BLOCK_TYPE_LABEL` 두 곳.
8. 사용자 데이터가 필요하면 `board/BoardContext.tsx`의 `BoardActions`/데이터와 `app/useUserData.ts`(또는 전용 `app/use*.ts` 훅)로 받습니다. 블록이 IPC를 직접 부르지 않습니다.
9. 스타일은 `board/board.css`.

## 편집기

10. `editor/WidgetGallery.tsx`: 갤러리 항목. 데이터가 없으면 예시 데이터로 미리보기(앱을 막 켰을 때 예시가 실제 위젯에 보이지 않게 주의).
11. `editor/inspector/BlockProps.tsx`(+ 필요하면 `widgetFields.tsx`): 설정 UI. 숫자 칸은 blur/Enter에서 확정.

## 마무리

- `pnpm typecheck && pnpm lint && pnpm test`
- `README.md` 기능 표, `CHANGELOG.md` 다음 버전 항목.
- 수동 확인: 갤러리에서 끌어 놓기, 크기 바꾸기(겹친 블록 밀기), 각 크기 모양, 사용 모드에서 누르기, 테마 두 개에서의 색.
