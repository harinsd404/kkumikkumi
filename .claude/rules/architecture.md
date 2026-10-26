# 구조 원칙

## 프로세스 경계

- **main**: 파일, DB, 창, OS 연동, 입력 검증. **renderer**: UI만. 둘 사이는 타입 있는 IPC입니다.
- IPC 채널 이름은 `apps/desktop/src/shared/channels.ts`의 `CHANNELS`, 입출력 타입은 `shared/api.ts`. preload는 이 목록에 있는 채널만 호출을 허용하고 최소 API만 노출합니다.
- main 핸들러는 영역별로 `src/main/ipc/handlers/<영역>.ts`에 두고 `ipc/handlers.ts`의 `createHandlers`에서 합칩니다. **모든 핸들러는 입력을 zod로 다시 검증합니다**(renderer 타입은 신뢰하지 않음). 공용 입력 스키마는 `ipc/inputs.ts`, 오류는 `ipc/errors.ts`·리포지토리의 `NotFoundError`/`ConflictError`.
- 발신자 검사: 우리 앱 페이지(메인 프레임)에서 온 호출만 처리합니다(`appUrl.ts`, NFC 정규화 비교).

## 단일 출처

- 스키마(zod)는 `packages/schema`가 단일 출처입니다. 저장, IPC 경계, 동기화에서 반드시 검증합니다.
- 블록 크기표 `BLOCK_SIZES`, 격자 판정(`canPlace`, `findFreeSlot`)도 schema 패키지에 있습니다.
- main·renderer가 함께 쓰는 순수 계산은 `apps/desktop/src/shared/`(예: `habits.ts`, `timer.ts`, `pomodoro.ts`).

## 순수 함수 + 테스트

- 시간, 날짜, 격자, 색, 충돌·병합 판정 같은 로직은 순수 함수로 분리하고 Vitest 단위 테스트를 둡니다. 시간 로직은 fake timers로 테스트합니다.
- 보드 렌더러(`renderer/src/board/`)는 electron을 import하지 않는 순수 React입니다.
- 편집 상태(reducer/store)는 UI와 분리해 테스트합니다(`renderer/src/editor/state`).
- main의 SQLite·sharp를 쓰는 테스트는 `pnpm test:electron`으로 Electron의 Node에서 돌립니다(`src/main/**/__tests__`).
