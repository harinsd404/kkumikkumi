---
paths:
  - 'apps/desktop/src/main/sync/**'
  - 'apps/desktop/src/main/ipc/handlers/sync.ts'
  - 'apps/desktop/src/renderer/src/pages/settings/SyncSection.tsx'
  - 'apps/desktop/src/renderer/src/app/syncReadiness.ts'
  - 'apps/desktop/src/renderer/src/app/saveBarrier.ts'
  - 'apps/sync-server/**'
  - 'packages/schema/src/sync.ts'
  - 'deploy/sync/**'
---

# 개인 서버 동기화 (프로토콜 v2)

운영·설치 문서는 `docs/self-hosting.md`. 기본은 꺼져 있고, 연결하지 않아도 모든 기능이 로컬에서 동작해야 합니다.

## 범위

- 동기화: 할 일·카테고리·스프린트·메모·일정·시간표·습관/체크·일기/사진·타이머 기록·테마/이미지/규칙·색 조합·공통 설정. 컬렉션 목록의 단일 출처는 `packages/schema/src/sync.ts`의 `SYNC_COLLECTIONS`.
- 기기별로 남기는 것: 접속키, MCP 권한, 창 위치, 실행 중 타이머. 같은 타이머를 여러 기기에서 중복 실행하지 않습니다.
- 앱과 서버는 같은 계약(`schema/src/sync.ts`)을 씁니다. 계약을 바꾸면 양쪽과 `SYNC_VERSION` 호환을 함께 봅니다. v1 API는 426으로 중지했습니다.

## 동작 원칙

- 로컬 SQLite에 먼저 저장합니다. 마지막으로 확인한 서버 스냅샷과 로컬 DB의 차이가 영속 변경 목록입니다(메모리 큐에만 의존하지 않음).
- `revision`과 `mutationId`로 중복·경합을 막고 3-way merge합니다. 서로 다른 항목은 자동 병합, 같은 항목 충돌·삭제/수정 충돌·부모 참조 충돌은 사용자가 고릅니다. **기기 시계로 승자를 정하지 않습니다.** 고르기 전 양쪽을 `sync-backups`/`sync-blobs`에 보관합니다.
- 기준점은 서버/계정 ID에 묶입니다(URL이 아님). 같은 서버의 주소만 바꾸면 기준점을 유지하고 주소만 갱신합니다. 서버/계정이 바뀌면 자동 업로드를 멈추고 명시적 가져오기를 요구합니다.
- 이미지는 계정별 SHA-256 저장소(`/v2/blobs/<sha256>`)로 따로 보냅니다. 받은 쪽은 해시·PNG/JPEG 형식·실제 디코딩·크기를 확인한 뒤 적용합니다. 누락 파일 참조는 거부합니다.
- 파일 적용 의도와 DB 행/기준점을 한 트랜잭션에 기록하고, 시작 시 다른 데이터 접근 전에 재실행해 중간 종료를 복구합니다.
- 반영 전 화면의 저장을 기다립니다(`flushRenderer.ts`). 글 입력 중·편집 모드·대화창·저장 실패가 있으면 반영을 미룹니다. 입력 대기, 진행 중 저장, 화면 응답 대기(최대 10초), 실제 저장 실패는 서로 다른 코드로 구분합니다.
- 진행 중인 IPC/MCP 파일 작업은 최대 10초 기다린 뒤 같은 시도를 이어갑니다. 스냅샷/적용 중 새 데이터 호출은 순서대로 대기시키고, 폴더 열기·MCP 연결 제어는 막지 않습니다. 네트워크 요청 중에는 잠그지 않습니다.
- 제한: JSON 문서·요청 8 MiB, 이미지 하나 5 MiB, 계정 이미지 합계 512 MiB.

## 보안

- 접속키는 Electron `safeStorage`로 암호화하고 UI로 다시 돌려주지 않습니다. 서버는 키의 SHA-256 해시만 저장하며 공개 가입이 없습니다.
- 원격은 HTTPS만, HTTP는 루프백(SSH 터널)만 허용합니다. 인증서 검증을 끄는 옵션을 만들지 않습니다. 도메인 없는 IP HTTPS 배포(Certbot 갱신·Nginx 재읽기 systemd timer)는 `docs/self-hosting.md`.
- 서버 기본 포트는 127.0.0.1에만 바인딩합니다. 서버 운영자는 데이터를 볼 수 있습니다(종단간 암호화 없음) — 문서에 그대로 밝힙니다.
- 접속키·SSH 키·실제 데이터·백업은 커밋하지 않습니다(`apps/sync-server/data/`는 gitignore).

## 서버

- `apps/sync-server`: Node 24 HTTP + `node:sqlite`, 계정 관리 CLI(`admin.ts`: create-account, rotate-key, backup, restore-account). esbuild로 단일 파일 번들 → Docker 이미지(`deploy/sync/compose.yaml`).
- 서버 DB 백업은 실행 중 `admin.js backup`으로 합니다(.db 파일 직접 복사 금지).
