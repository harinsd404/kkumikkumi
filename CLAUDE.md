@AGENTS.md

## Claude Code 전용

- `.claude/rules/`는 자동으로 로드됩니다. 공통 규칙은 항상, 도메인 규칙은 해당 경로 파일을 다룰 때 읽히므로 위 표의 파일을 따로 열 필요가 없습니다.
- `.claude/hooks/`가 "절대 어기면 안 되는 규칙"을 도구 호출 단계에서 차단합니다. 차단되면 사유를 읽고 규칙에 맞게 바꾸세요. 우회하지 마세요.
- 파일을 고치면 Prettier가 자동으로 정리하고(`format-file.mjs`), 작업을 끝낼 때 바뀐 코드가 있으면 타입 검사와 ESLint가 돌아 실패 시 멈춤을 막습니다(`check-on-stop.mjs`). 테스트는 `verifier` 에이전트로 돌립니다.
- 자주 쓰는 검증 명령(`pnpm typecheck/lint/test`, `git status/diff/log`)은 `.claude/settings.json`에서 미리 허용돼 있습니다.
- 스킬: `add-widget`, `add-user-data`, `release`
- 에이전트(출력이 큰 작업): `verifier`(타입 검사·린트·테스트 요약), `electron-docs-researcher`(Electron 44 API 확인)
