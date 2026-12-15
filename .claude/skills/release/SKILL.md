---
name: release
description: 버전 올리기, macOS DMG·Windows 설치 파일 빌드, GitHub 릴리스 올리기 작업 시 사용. CHANGELOG/README 갱신과 CI artifact 받기 절차.
---

# 릴리스

자세한 배경은 `docs/release.md`(macOS), `docs/windows.md`(Windows). 서명·공증 인증서가 없어 macOS는 ad-hoc 서명, Windows는 서명 없음입니다.

## 1. 버전 · 문서

- 버전은 `apps/desktop/package.json`의 `version`만 올립니다(새 기능 = 마이너, 수정만 = 패치).
- `CHANGELOG.md` 맨 위에 `## <버전> — <날짜>`: 새 기능 / 바뀐 점 / 고친 점 / 업데이트 방법. 외부 기여면 PR 링크와 기여자.
- `README.md`: 맨 위 다운로드 링크 두 개(macOS `kkumikkumi-<버전>-arm64.dmg`, Windows `kkumikkumi-<버전>-x64-setup.exe`)의 버전, 설치 절의 파일 이름, 기능 표·로드맵·기여 목록.
- 사용자 UI 이름(메뉴·설정 구역 이름)을 문서에 쓸 때는 코드에서 실제 문구를 확인합니다.

## 2. 검증 · macOS 빌드 (Mac에서)

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm test:electron
rm -rf apps/desktop/dist && pnpm dist
codesign --verify --deep --strict apps/desktop/dist/mac-arm64/kkumikkumi.app
shasum -a 256 apps/desktop/dist/*.dmg
```

- 실제 데이터로 시험하지 않습니다. 시험은 `KKUMI_SMOKE_DATA_DIR=kkumikkumi-smoke pnpm dist` 빌드로 하고, 끝나면 시험 설정 없이 다시 `pnpm dist`(시험 빌드를 배포하지 않음).

## 3. Windows 설치 파일 (Mac에서 만들지 않음)

- 버전 커밋을 `main`에 push하면 CI(`.github/workflows/desktop.yml`)가 Windows 설치 파일을 만듭니다.
- `gh run list --limit 3` → `gh run watch <run-id> --exit-status` → `gh run download <run-id> -n windows-installer -D <스크래치 폴더>`.
- 파일 이름의 버전이 새 버전인지 확인합니다(이전 커밋의 실행 결과를 받지 않게).

## 4. GitHub 릴리스 (외부 공개 — 사용자 확인 후)

```sh
gh release create v<버전> apps/desktop/dist/kkumikkumi-<버전>-arm64.dmg <폴더>/kkumikkumi-<버전>-x64-setup.exe \
  --target <빌드한 커밋의 전체 SHA> --title "꾸미꾸미 <버전>" --notes-file <노트>
```

- `--target`에는 짧은 SHA가 아니라 전체 SHA를 넣습니다(짧으면 422 오류).
- 노트: CHANGELOG의 그 버전 + 설치 방법(macOS "확인 없이 열기", Windows SmartScreen "추가 정보 → 실행") + 두 파일의 SHA-256.
- 올린 뒤 README 다운로드 링크가 열리는지 확인: `curl -sIL -o /dev/null -w "%{http_code}" <링크>`가 200.
- DMG는 130MB 정도라 저장소에 커밋하지 않습니다(dist/는 gitignore).
