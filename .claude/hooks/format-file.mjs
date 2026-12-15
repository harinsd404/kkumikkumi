// PostToolUse(Edit|MultiEdit|Write): 고친 파일 하나를 Prettier로 정리한다.
// .prettierignore와 지원하지 않는 확장자는 Prettier가 알아서 건너뛴다. 실패해도 작업을 막지 않는다.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const input = JSON.parse(readFileSync(0, 'utf8'))
const projectDir = process.env.CLAUDE_PROJECT_DIR ?? input.cwd
const file = input.tool_input?.file_path
if (!file) process.exit(0)

const rel = path.relative(projectDir, path.resolve(projectDir, file))
if (rel.startsWith('..') || path.isAbsolute(rel)) process.exit(0)

try {
  execFileSync(
    'pnpm',
    ['exec', 'prettier', '--write', '--ignore-unknown', '--log-level', 'warn', rel],
    {
      cwd: projectDir,
      stdio: ['ignore', 'ignore', 'pipe'],
      timeout: 20_000,
    },
  )
} catch {
  // 문법 오류 등으로 포맷하지 못하면 Stop 훅의 검사에서 드러난다.
}
