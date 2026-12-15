// CI: AGENTS.md의 "절대 어기면 안 되는 규칙" 중 기계로 확인할 수 있는 것을 검사한다.
// Claude Code 훅(.claude/hooks)은 편집 시점에만 막으므로, 다른 도구나 외부 PR로 들어온 변경은 여기서 잡는다.
// 사용: node .github/scripts/check-invariants.mjs [기준 커밋]
//   기준 커밋을 주면 그 커밋에 이미 있던 마이그레이션이 바뀌었는지도 확인한다.
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim()
const base = process.argv[2]
const errors = []

// 1. 기존 DB 마이그레이션 수정·삭제·이름 변경 금지
const MIGRATIONS = 'apps/desktop/src/main/db/migrations'
const MIGRATION_FILE = /^apps\/desktop\/src\/main\/db\/migrations\/\d{3}_[^/]+\.ts$/
if (base && !/^0+$/.test(base)) {
  const diff = execFileSync(
    'git',
    ['diff', '--name-status', '--no-renames', base, 'HEAD', '--', MIGRATIONS],
    { cwd: root, encoding: 'utf8' },
  )
  for (const line of diff.split('\n').filter(Boolean)) {
    const [status, file] = line.split('\t')
    if (status !== 'A' && MIGRATION_FILE.test(file)) {
      errors.push(
        `${file}: 이미 있는 마이그레이션이 바뀌었습니다(${status}). 다음 번호의 새 마이그레이션으로 추가하세요.`,
      )
    }
  }
} else {
  console.log('기준 커밋이 없어 마이그레이션 변경 검사는 건너뜁니다.')
}

// 2. main 프로세스 창 보안 설정 완화 금지 (테스트 코드 제외)
const WEAK = [
  /contextIsolation\s*:\s*false/,
  /nodeIntegration(?:InWorker|InSubFrames)?\s*:\s*true/,
  /sandbox\s*:\s*false/,
  /webSecurity\s*:\s*false/,
  /allowRunningInsecureContent\s*:\s*true/,
  /webviewTag\s*:\s*true/,
]
function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name !== '__tests__' && entry.name !== 'node_modules') yield* walk(full)
    } else if (entry.name.endsWith('.ts')) {
      yield full
    }
  }
}
for (const file of walk(path.join(root, 'apps/desktop/src/main'))) {
  const text = readFileSync(file, 'utf8')
  for (const re of WEAK) {
    if (re.test(text)) {
      errors.push(
        `${path.relative(root, file)}: 창 보안 설정 완화(${re.source.replace(/\\s\*/g, ' ')})`,
      )
    }
  }
}

// 3. electron-builder.yml 퓨즈 값 유지
const REQUIRED_FUSES = {
  runAsNode: 'false',
  enableNodeOptionsEnvironmentVariable: 'false',
  enableNodeCliInspectArguments: 'false',
  enableEmbeddedAsarIntegrityValidation: 'true',
  onlyLoadAppFromAsar: 'true',
}
const builder = readFileSync(path.join(root, 'apps/desktop/electron-builder.yml'), 'utf8')
for (const [key, value] of Object.entries(REQUIRED_FUSES)) {
  const actual = builder.match(new RegExp(`^\\s+${key}:\\s*(\\w+)`, 'm'))?.[1]
  if (actual !== value) {
    errors.push(
      `electron-builder.yml: 퓨즈 ${key}는 ${value}여야 합니다(현재 ${actual ?? '없음'}).`,
    )
  }
}

if (errors.length) {
  console.error(`규칙 위반 ${errors.length}건:\n- ${errors.join('\n- ')}`)
  process.exit(1)
}
console.log('규칙 검사 통과')
