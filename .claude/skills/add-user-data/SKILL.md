---
name: add-user-data
description: 새 사용자 데이터(SQLite 표나 설정 키)를 추가할 때 사용. 마이그레이션, 스키마, 리포지토리, IPC, 동기화, MCP까지 이어지는 절차.
---

# 새 사용자 데이터 추가

규칙은 `.claude/rules/data.md`, `.claude/rules/architecture.md`, `.claude/rules/sync.md`를 따릅니다. 예시: 습관(`habits`, 마이그레이션 009).

작은 설정·목록(수십 개 이하, 표가 필요 없는 것)은 표 대신 `settings` 키값(`db/repos/kv.ts`의 `kvSetting`)을 씁니다. 그때는 1·3단계 대신 `SettingsRepo`에 키를 추가합니다.

1. **마이그레이션**: `apps/desktop/src/main/db/migrations/NNN_<이름>.ts`(다음 번호), `migrations/index.ts`에 등록, `db/__tests__/migrate.test.ts` 반영. `STRICT`, 시각 epoch ms, 날짜 `YYYY-MM-DD`, 부모 삭제 동작 명시. 기존 마이그레이션 파일은 고치지 않습니다.
2. **스키마**: `packages/schema/src/userdata.ts`에 zod 스키마와 상한 상수(`MAX_<이름>`), `__tests__/userdata.test.ts`.
3. **리포지토리**: `db/repos/<이름>.ts`(DB 핸들 주입, 행 ↔ 객체 후 zod 검증), `repos/index.ts`의 `Repos`에 등록, `db/__tests__/repos.test.ts`(in-memory DB).
4. **IPC**: `shared/channels.ts`의 `CHANNELS`, `shared/api.ts` 타입, `main/ipc/handlers/<이름>.ts`(입력 `z.strictObject`로 재검증, 상한은 `ConflictError`, 없으면 `NotFoundError`), `ipc/handlers.ts`의 `createHandlers`에 합치기, `ipc/__tests__/handlers.test.ts`.
5. **화면**: `renderer/src/app/use<이름>.ts` 훅에서 `window.api`로 읽고, `data:changed`에 다시 읽습니다. 비동기 저장은 `trackSave`로 감쌉니다.
6. **동기화**: 기기 간 맞춰야 하는 데이터면(대부분) `packages/schema/src/sync.ts`의 `SYNC_COLLECTIONS`·shapes·문서 스키마·참조 검사, `main/sync/data.ts`의 스냅샷 읽기와 적용(지우기·넣기), 관련 테스트(`sync/__tests__/full.test.ts`, `schema/__tests__/sync.test.ts`)를 고칩니다. 기기별로 남길 데이터면 제외 이유를 `docs/self-hosting.md`에 적습니다.
7. **MCP(선택)**: AI가 다뤄도 되는 데이터면 `main/mcp/tools.ts`에 도구(IPC 핸들러 호출, 쓰기는 readwrite만), `mcp/__tests__/tools.test.ts`, `docs/mcp.md`. 개인적인 내용(일기 등)은 열지 않습니다.
8. **테마와 독립**: 사용자 데이터는 테마에 넣지 않습니다. 블록이 가리켜야 하면 props에 nullable UUID(`add-widget` 스킬).

검증: `pnpm typecheck && pnpm lint && pnpm test && pnpm test:electron`. 문서: README 기능 표, CHANGELOG.
