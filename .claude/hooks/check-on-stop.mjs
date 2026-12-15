// Stop: 작업을 끝내기 전에, 바뀐 코드가 있으면 타입 검사와 ESLint를 돌린다.
// 실패하면 exit 2로 멈춤을 막고 오류 요약을 Claude에게 돌려준다. 한 번 막은 뒤(stop_hook_active)에는 다시 막지 않는다.
// 테스트는 오래 걸려 넣지 않았다. 필요하면 verifier 에이전트를 쓴다.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const input = JSON.parse(readFileSync(0, 'utf8'))
if (input.stop_hook_active) process.exit(0)
const projectDir = process.env.CLAUDE_PROJECT_DIR ?? input.cwd

const run = (cmd, args) =>
  execFileSync(cmd, args, { cwd: projectDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

// 커밋 전 변경(추적 중 수정 + 새 파일) 중 코드 파일만
const changed = run('git', ['status', '--porcelain', '--untracked-files=all'])
  .split('\n')
  .filter(Boolean)
  .map((line) => line.slice(3).split(' -> ').pop())
  .filter((file) => /\.(ts|tsx|mts|js|mjs)$/.test(file) && !file.startsWith('spikes/'))
  .filter((file) => existsSync(path.join(projectDir, file)))
if (!changed.length) process.exit(0)

const failures = []
const tail = (text, lines = 40) => text.trim().split('\n').slice(-lines).join('\n')
for (const [label, cmd, args] of [
  ['pnpm typecheck', 'pnpm', ['typecheck']],
  ['eslint (바뀐 파일)', 'pnpm', ['exec', 'eslint', '--no-warn-ignored', ...changed]],
]) {
  try {
    run(cmd, args)
  } catch (error) {
    failures.push(`## ${label}\n${tail(`${error.stdout ?? ''}\n${error.stderr ?? ''}`)}`)
  }
}

if (failures.length) {
  process.stderr.write(
    `끝내기 전 검사에서 실패했습니다. 고친 뒤 마무리하세요.\n\n${failures.join('\n\n')}`,
  )
  process.exit(2)
}
