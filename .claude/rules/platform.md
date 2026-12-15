---
paths:
  - 'apps/desktop/src/main/**'
  - 'apps/desktop/src/preload/**'
  - 'apps/desktop/electron-builder.yml'
  - 'apps/desktop/scripts/**'
  - '.github/workflows/**'
---

# macOS · Windows

- 지원 대상은 macOS(Apple Silicon)와 Windows x64입니다. OS 의존 코드는 `process.platform`으로 나눠 해당 모듈(`menu.ts`, `window/boardWindow.ts`, `mcp/endpoint.ts`·`bridge.ts` 등) 안에 가둡니다. 화면 코드에 플랫폼 분기를 퍼뜨리지 않습니다.
- 창: macOS는 앱이 그리는 타이틀바 36px(`titleBarStyle: hiddenInset`), Windows는 OS 기본 제목 표시줄. 창 비율은 잠그지 않습니다(`setAspectRatio` 쓰지 않음). 창 경계·최대화 복원과 화면 변경 보정은 `src/main/window/`의 순수 함수(`displayFit` 등)와 테스트, 실제 Electron 검사(`test:window`)로 확인합니다. 플랫폼별 동작은 `docs/verified-facts.md`를 따릅니다.
- AI 연결: macOS는 Unix 소켓(`userData/mcp/kkumikkumi.sock`, 폴더 0700·소켓 0600, `/usr/bin/nc -U`로 연결), Windows는 사용자별 비밀값으로 인증하는 Named Pipe와 `kkumikkumi.exe --mcp-stdio` 중계.
- 데이터 위치: macOS `~/Library/Application Support/kkumikkumi`, Windows `%APPDATA%/kkumikkumi`.
- 네이티브 바이너리(sharp)는 빌드 호스트에서 설치한 것만 들어갑니다(`pnpm-workspace.yaml`의 `supportedArchitectures: current`). macOS의 `node_modules`를 Windows로 복사하거나 Mac에서 Windows 설치 파일을 만들지 마세요. Windows 설치 파일은 Windows 또는 CI(`.github/workflows/desktop.yml`)에서 만듭니다.
- 단축키는 macOS 관례(⌘)를 기준으로 하고 Windows는 Ctrl로 대응합니다.
- Windows 실제 동작(한글 입력, 알림, 설치/제거, 배율)은 Claude가 확인할 수 없으므로 `docs/windows.md`의 수동 확인 항목으로 남깁니다.
