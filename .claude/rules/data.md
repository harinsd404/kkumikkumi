---
paths:
  - 'apps/desktop/src/main/db/**'
  - 'apps/desktop/src/main/themes/**'
  - 'apps/desktop/src/main/assets/**'
  - 'apps/desktop/src/main/diary/**'
  - 'apps/desktop/src/main/ipc/**'
  - 'apps/desktop/src/main/bootstrap.ts'
  - 'packages/schema/**'
---

# 데이터 · 저장

## SQLite (사용자 데이터)

- `node:sqlite`를 main에서만 엽니다(`db/connection.ts`). better-sqlite3는 Electron 44 prebuild가 없어 쓰지 않습니다.
- 마이그레이션은 `PRAGMA user_version` 러너(`db/migrate.ts`). 파일은 `db/migrations/NNN_<이름>.ts`, 버전은 1부터 연속이며 `migrations/index.ts`에 등록합니다. 버전마다 한 트랜잭션입니다.
- **이미 있는 마이그레이션 파일은 수정하지 않습니다**(hook이 차단). 바꿀 것은 다음 번호로 추가하고 `db/__tests__/migrate.test.ts`에 반영합니다. 앱보다 새 DB는 `FutureDbVersionError`로 거부합니다.
- 표는 `STRICT`, 시각은 epoch ms 정수(`created_at`/`updated_at`), 날짜는 `YYYY-MM-DD` 문자열. 부모를 지울 때의 동작(`CASCADE`/`SET NULL`)을 명시합니다.
- 리포지토리는 `db/repos/<영역>.ts`에 DB 핸들을 주입받는 클래스로 두고 `repos/index.ts`의 `Repos`에 등록합니다. 행 ↔ 객체 변환 후 zod 스키마로 검증합니다. in-memory DB로 테스트합니다.
- 작은 설정·목록은 `settings` 표의 키값(`repos/kv.ts`의 `kvSetting(db, '<키>', Schema)`)으로 저장합니다(예: `pomodoro`, `timetablePrefs`, `colorCombos`, `mcp`).
- 개수 상한은 schema 상수(`MAX_HABITS` 등)로 두고 핸들러에서 `ConflictError('<이름>_limit')`로 거부합니다.
- main에서 데이터가 바뀌면(MCP, 동기화) 열린 창에 `data:changed`를 보내 다시 읽게 합니다.

## 테마 폴더

- `userData/themes/<id>/theme.json` + `assets/<sha256>.<ext>`. 원자적 저장(임시 파일 후 rename), 읽기 시 `ThemeSchema` 검증(실패해도 파일은 건드리지 않음), 스키마 마이그레이션 훅(`packages/schema/src/migrations.ts`).
- 테마별 쓰기는 순서대로 처리합니다(저장·정리·이름 바꾸기·되돌리기 경합 방지).
- 고아 에셋 정리(`pruneAssets`)는 편집 종료 때 하지 않고 앱 시작 때 10분 유예로 합니다(실행 취소가 지운 에셋을 다시 참조할 수 있음 — `missing_asset_file` 회귀).
- 블록 props의 사용자 데이터 참조(`listId`, `memoId`, `timetableId`, `eventId`, `sprintId`)는 `null` = 자동/기본입니다. 참조가 사라져도 테마는 유효해야 합니다. 새 참조를 추가하면 nullable로 두고 `.default(null)`로 기존 테마를 읽습니다.

## 에셋 · 일기 사진

- 사진 요청 실패는 제한적으로 재시도하고 창 재방문 시 복구합니다. 에셋 오류는 캐시하지 않고 경로 없는 오류 종류만 기록합니다(`assets/protocol.ts`, 실제 Electron 검사 `test:images`).
- 에셋: 입력 PNG/JPG/WebP → sharp 디코딩 → 긴 변 상한(image 3200px) → PNG(투명) 또는 JPEG로 재인코딩 → sha256. 저장 형식은 PNG/JPEG만.
- 일기 사진은 `userData/diary/<hash>.<ext>`(폴더 0700), `kkumi-asset://diary/`로 표시. 앱이 저장한 사진만 참조할 수 있고 쓰지 않는 사진은 시작 때 정리(10분 유예).

## 스키마 패키지

- `packages/schema/src`: `theme.ts`(테마·블록·`BLOCK_SIZES`·`LIMITS`), `userdata.ts`(사용자 데이터), `sync.ts`(동기화 계약), `grid.ts`(격자 판정), `defaults.ts`, `migrations.ts`.
- 객체 스키마는 `z.strictObject`로 미지의 키를 거부합니다. 기존 데이터에 없던 필드를 추가하면 `.default(...)`로 옛 파일을 읽을 수 있게 합니다.
