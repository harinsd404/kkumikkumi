# 꾸미꾸미(kkumikkumi) 에이전트 가이드

macOS·Windows x64 데스크탑 앱. 일반 창 안의 "보드"를 위젯 블록, 사진, 스티커로 꾸미고 할 일·캘린더·타이머·메모·시간표·습관·일기를 씁니다. 이 파일은 모든 AI 도구가 읽는 공용 입구이며, 상세 규칙은 `.claude/rules/`에 있습니다.

## 스택

- pnpm 모노레포: `apps/desktop`(앱), `apps/sync-server`(선택적 개인 동기화 서버), `packages/schema`(zod 스키마 단일 출처). `spikes/`는 워크스페이스 밖.
- Electron 44 + electron-vite 5 + React 19 + TypeScript(strict), zod 4, Vitest
- 사용자 데이터는 `node:sqlite`(better-sqlite3 아님), 테마는 폴더(`theme.json` + `assets/<hash>.<ext>`), 이미지는 sharp
- 패키징: electron-builder(macOS DMG arm64, Windows NSIS x64)
- **Electron API는 기억으로 쓰지 마세요.** 설치된 `node_modules/electron/electron.d.ts`(플랫폼 표기 포함)와 공식 문서로 확인하고, 확인한 사실은 `docs/verified-facts.md`에 기록합니다.

## 명령어

- 개발 실행: `pnpm dev` (main/IPC 코드를 바꾸면 다시 켜야 반영)
- 검증: `pnpm typecheck`, `pnpm lint`(ESLint + Prettier), `pnpm test`(Vitest), `pnpm test:electron`(main 프로세스 테스트 — SQLite·sharp를 Electron의 Node로 실행), 실제 Electron 창 검사 `pnpm --filter @kkumikkumi/desktop test:images|test:editor|test:window`
- 빌드: `pnpm build` / macOS DMG: `pnpm dist` / Windows 설치 파일(Windows에서): `pnpm --filter @kkumikkumi/desktop dist:win`
- 새 패키지: `pnpm add <패키지> --filter <워크스페이스>`. 추가할 때 이유와 대안을 `docs/dependencies.md`에 한 줄로 적습니다. 네이티브 모듈은 최소화합니다.

## 절대 어기면 안 되는 규칙

Claude Code에서는 `.claude/hooks/`가 자동으로 차단하지만, 다른 도구는 직접 지켜야 합니다. CI(`.github/scripts/check-invariants.mjs`)도 마이그레이션 수정, 창 보안 설정 완화, 퓨즈 완화를 검사합니다.

- 패키지 매니저는 **pnpm만** 사용합니다. `npm install`, `yarn`, `bun`, `npx`를 쓰지 마세요.
- **이미 있는 DB 마이그레이션 파일(`apps/desktop/src/main/db/migrations/NNN_*.ts`)은 수정하지 않습니다.** 배포된 사용자 DB가 이미 그 버전을 지났습니다. 바꿀 것이 있으면 다음 번호의 새 마이그레이션을 추가합니다.
- 창 보안 설정(`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`)과 `electron-builder.yml`의 Electron 퓨즈를 완화하지 않습니다.
- 키 입력 내용, 할 일 제목, 일정, 메모, 이미지 경로 같은 사용자 데이터를 로그에 남기지 않습니다. 오류 기록에는 태그와 오류 종류만 씁니다.
- renderer와 `packages/schema`는 `electron`을 import하지 않습니다(schema는 `react`도 금지, ESLint가 막습니다).
- 이미지 저장 형식은 sharp로 재인코딩한 PNG/JPEG만. SVG, 원시 CSS/HTML 문자열은 어떤 경로로도 받지 않습니다.

## 상세 규칙 — 작업 전에 해당 파일을 읽으세요

| 작업 대상                                                                                  | 규칙 파일                                                                                |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| 모든 작업                                                                                  | `.claude/rules/product.md`, `.claude/rules/architecture.md`, `.claude/rules/workflow.md` |
| main 프로세스·preload·창·패키징 (`src/main`, `src/preload`, `electron-builder.yml`)        | `.claude/rules/security.md`, `.claude/rules/platform.md`                                 |
| DB·리포지토리·테마 폴더·에셋·스키마 (`src/main/db`, `themes`, `assets`, `packages/schema`) | `.claude/rules/data.md`                                                                  |
| 화면 (`src/renderer`)                                                                      | `.claude/rules/renderer.md`                                                              |
| 동기화 (`src/main/sync`, `apps/sync-server`, `schema/src/sync.ts`, `deploy/sync`)          | `.claude/rules/sync.md`                                                                  |
| AI 연결 (`src/main/mcp`)                                                                   | `.claude/rules/mcp.md`                                                                   |
| 새 위젯(블록 종류) 추가 절차                                                               | `.claude/skills/add-widget/SKILL.md`                                                     |
| 새 사용자 데이터(표) 추가 절차                                                             | `.claude/skills/add-user-data/SKILL.md`                                                  |
| 버전 올리기·DMG/Windows 빌드·GitHub 릴리스                                                 | `.claude/skills/release/SKILL.md`                                                        |

사용자 문서: `README.md`, `CHANGELOG.md`, `docs/`(release, windows, self-hosting, mcp, fonts, dependencies, verified-facts).

## 브랜치 · 커밋

- `main` 하나로 개발합니다. 외부 기여는 PR로 받아 `main`에 머지합니다.
- 커밋 메시지: `<type>: <한글 설명>` (예: `feat:`, `fix:`, `build:`, `docs:`, `test:`). 한 단계가 끝나면 커밋합니다.
