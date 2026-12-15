// PreToolUse(Edit|MultiEdit|Write): 절대 어기면 안 되는 파일 규칙을 막는다.
// 편집을 적용한 "결과 파일"을 만들어 검사하므로, 기존에 있던 내용은 문제 삼지 않는다.
// exit 2 = 차단, stderr가 Claude에게 사유로 전달된다. 스크립트 오류는 exit 1로 끝나 차단하지 않는다(fail-open).
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const input = JSON.parse(readFileSync(0, 'utf8'))
const { tool_name: tool, tool_input: args = {} } = input
const projectDir = process.env.CLAUDE_PROJECT_DIR ?? input.cwd
const filePath = path.resolve(projectDir, args.file_path ?? '')
const rel = path.relative(projectDir, filePath).split(path.sep).join('/')

function block(reason) {
  process.stderr.write(reason)
  process.exit(2)
}

// 커밋된 마이그레이션만 막는다. 아직 커밋하지 않은 새 마이그레이션은 고칠 수 있다.
if (/^apps\/desktop\/src\/main\/db\/migrations\/\d{3}_[^/]+\.ts$/.test(rel)) {
  let committed = false
  try {
    execFileSync('git', ['cat-file', '-e', `HEAD:${rel}`], { cwd: projectDir, stdio: 'ignore' })
    committed = true
  } catch {
    // HEAD에 없으면 새 파일
  }
  if (committed) {
    block(
      `${rel}은 이미 커밋된 DB 마이그레이션이라 수정할 수 없습니다. 배포된 사용자 DB가 이 버전을 지났습니다. ` +
        '바꿀 것은 다음 번호의 새 마이그레이션(migrations/index.ts에 등록)으로 추가하세요.',
    )
  }
}

const before = existsSync(filePath) ? readFileSync(filePath, 'utf8') : ''

function applyEdit(text, { old_string: oldStr, new_string: newStr, replace_all: all }) {
  if (oldStr === undefined || !text.includes(oldStr)) return null
  return all ? text.split(oldStr).join(newStr) : text.replace(oldStr, () => newStr)
}

let after = null
if (tool === 'Write') after = args.content ?? ''
if (tool === 'Edit') after = applyEdit(before, args)
if (tool === 'MultiEdit') {
  after = before
  for (const edit of args.edits ?? []) {
    after = after === null ? null : applyEdit(after, edit)
  }
}
// 적용할 수 없는 편집은 도구가 스스로 실패하므로 여기서는 통과시킨다.
if (after === null) process.exit(0)

// 테스트 코드는 일부러 잘못된 값을 쓸 수 있어 제외한다.
if (/^apps\/desktop\/src\/main\/.+\.ts$/.test(rel) && !rel.includes('/__tests__/')) {
  const WEAK = [
    /contextIsolation\s*:\s*false/g,
    /nodeIntegration(?:InWorker|InSubFrames)?\s*:\s*true/g,
    /sandbox\s*:\s*false/g,
    /webSecurity\s*:\s*false/g,
    /allowRunningInsecureContent\s*:\s*true/g,
    /webviewTag\s*:\s*true/g,
  ]
  const count = (text, re) => (text.match(re) ?? []).length
  const added = WEAK.filter((re) => count(after, re) > count(before, re)).map((re) =>
    re.source.replace(/\\s\*/g, ' '),
  )
  if (added.length) {
    block(
      `창 보안 설정을 완화할 수 없습니다: ${added.join(', ')}\n` +
        'contextIsolation/sandbox/webSecurity는 켜고 nodeIntegration은 끈 채로 두세요. main 기능은 preload 경유 IPC로 노출합니다.',
    )
  }
}

if (rel === 'apps/desktop/electron-builder.yml') {
  const REQUIRED = {
    runAsNode: 'false',
    enableNodeOptionsEnvironmentVariable: 'false',
    enableNodeCliInspectArguments: 'false',
    enableEmbeddedAsarIntegrityValidation: 'true',
    onlyLoadAppFromAsar: 'true',
  }
  const fuses = (text) =>
    Object.fromEntries(
      Object.keys(REQUIRED).map((k) => [
        k,
        text.match(new RegExp(`^\\s+${k}:\\s*(\\w+)`, 'm'))?.[1],
      ]),
    )
  const prev = fuses(before)
  const next = fuses(after)
  const loosened = Object.keys(REQUIRED).filter(
    (k) => prev[k] === REQUIRED[k] && next[k] !== REQUIRED[k],
  )
  if (loosened.length) {
    block(
      `electron-builder.yml의 Electron 퓨즈를 완화할 수 없습니다: ${loosened.join(', ')}\n` +
        '배포본에서 Node 실행 모드·NODE_OPTIONS·디버거 인자를 막고 asar 무결성을 유지해야 합니다.',
    )
  }
}
