---
paths:
  - 'apps/desktop/src/main/**'
  - 'apps/desktop/src/preload/**'
  - 'apps/desktop/src/renderer/index.html'
  - 'apps/desktop/electron-builder.yml'
---

# 보안 · 개인정보

## 창 · 렌더러

- 모든 창은 `src/main/security.ts`의 webPreferences(`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`)를 씁니다. 완화하지 마세요(hook이 차단합니다).
- `hardenWebContents`가 외부 탐색·리다이렉트·새 창·webview를 막습니다. 외부 링크가 필요해지면 허용 목록 + `shell.openExternal`로 처리합니다.
- renderer HTML의 CSP는 엄격하게 유지합니다. 앱 이미지는 `kkumi-asset://` 프로토콜로만 읽습니다.
- IPC 발신자는 `isTrustedFrame`(우리 앱 페이지의 메인 프레임)으로 확인합니다. 새 IPC·close-ready 같은 이벤트도 같은 검사를 거칩니다.

## 배포본

- 패키지된 앱은 `ELECTRON_RENDERER_URL`을 무시합니다(`appUrl.ts`). 개발 메뉴(다시 불러오기/개발자 도구)는 개발 중에만.
- `--remote-debugging-port`로 실행하면 종료합니다. 시험 빌드(`KKUMI_SMOKE_DATA_DIR`)만 예외입니다.
- `electron-builder.yml` 퓨즈(`runAsNode: false`, `enableNodeOptionsEnvironmentVariable: false`, `enableNodeCliInspectArguments: false`, `enableEmbeddedAsarIntegrityValidation: true`, `onlyLoadAppFromAsar: true`)를 완화하지 않습니다(hook이 차단합니다).
- 서명·공증 비밀 값은 환경변수나 키체인으로 주입하고 저장소에 넣지 않습니다.

## 입력 · 파일

- 사용자가 고른 파일과 동기화로 받은 파일은 신뢰하지 않습니다. 이미지는 sharp로 디코딩 → 축소 → PNG/JPEG 재인코딩 → sha256(재인코딩 바이트)으로 저장합니다(`main/assets/pipeline.ts`, 상한은 schema `LIMITS`). 확장자가 아니라 내용으로 형식을 판별합니다(`sniff.ts`).
- 파일 쓰기는 임시 파일 후 rename으로 원자적으로 합니다(`fsutil.ts`). 데이터 폴더 열기(`app.openFolder`)는 logs/userData만 허용합니다.
- 원시 CSS/HTML 문자열, SVG는 어떤 경로로도 받지 않습니다. 스타일은 `StyleSchema`/`DecorSchema` → CSS 변환 함수로만 만듭니다.

## 로그

- 오류 기록(`log.ts`, 로그 폴더 `main.log`)에는 태그와 오류 종류만 남깁니다. 할 일 제목, 일정, 메모, 파일 경로, 키 입력 같은 사용자 데이터는 남기지 않습니다.
