import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * 递归列出测试文件。
 * Node 22 的 `node --test <dir>` 会把目录当成入口模块解析（Cannot find module），
 * 故显式展开为文件列表，保证本地 Node 26 与 CI Node 22 行为一致。
 */
function listTestFiles(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const full = join(dir, entry.name);
      return entry.isDirectory() ? listTestFiles(full) : entry.name.endsWith('.test.js') ? [full] : [];
    })
    .sort();
}

export const THRESHOLDS = { lines: 80, branches: 70, functions: 75 };

/** 关键模块：单文件也必须达到门槛（防止全局覆盖率被低覆盖文件稀释）。 */
export const KEY_MODULES = [
  'src/shared/api-error.js',
  'src/shared/http-server.js',
  'src/shared/json-store.js',
  'src/shared/password.js',
  'src/shared/token.js',
  'src/todo/todo-store.js',
  'src/user/permissions.js',
  'src/user/auth.js',
  'src/user/validators.js',
  'src/user/user-service.js',
  'src/user/ui/actions.js',
  'src/user/ui/can.js',
  'src/user/ui/confirm.js',
  'src/user/ui/filters.js',
  'src/user/ui/pagination.js',
];

/**
 * 解析 Node 内置覆盖率表格。
 * Node 22+ 以"目录树"形式输出（目录独占一行，文件只写文件名），
 * 因此需要按缩进重建完整路径。
 * @returns {{ overall: object|null, files: Map<string, object> }}
 */
export function parseCoverageReport(text) {
  const files = new Map();
  let overall = null;
  const dirs = new Map();

  for (const rawLine of String(text).split('\n')) {
    const line = rawLine.replace(/\r$/, '');
    // 覆盖率表格前缀随 reporter 变化：spec reporter 为 ℹ，TAP（CI 非 TTY）为 #
    if (!/^[ℹ#]/.test(line) || !line.includes('|')) continue;

    const cells = line.split('|');
    if (cells.length < 4) continue;
    const nameCell = cells[0].replace(/^[ℹ#]/, '');
    const indent = nameCell.match(/^\s*/)?.[0].length ?? 0;
    const name = nameCell.trim();
    const nums = cells.slice(1, 4).map((cell) => cell.trim());
    const entry = {
      lines: Number(nums[0]),
      branches: Number(nums[1]),
      functions: Number(nums[2]),
    };

    // 目录行：名称非空、三个百分比单元格为空
    if (name && nums.every((value) => value === '')) {
      for (const depth of [...dirs.keys()]) {
        if (depth >= indent) dirs.delete(depth);
      }
      dirs.set(indent, name);
      continue;
    }
    if (nums.some((value) => value === '' || Number.isNaN(Number(value)))) continue;

    if (name === 'all files') {
      overall = entry;
      continue;
    }
    const prefix = [...dirs.entries()]
      .filter(([depth]) => depth < indent)
      .sort((a, b) => a[0] - b[0])
      .map(([, dirName]) => dirName)
      .join('/');
    files.set(prefix ? `${prefix}/${name}` : name, entry);
  }
  return { overall, files };
}

function belowThreshold(entry) {
  return (
    entry.lines < THRESHOLDS.lines ||
    entry.branches < THRESHOLDS.branches ||
    entry.functions < THRESHOLDS.functions
  );
}

function main() {
  const result = spawnSync(
    process.execPath,
    [
      '--test',
      '--experimental-test-coverage',
      // 不传 --test-coverage-* 阈值：Node 22 会按单文件判定，scripts/*.mjs 自身覆盖率低会误判失败。
      // 阈值统一由本脚本按「全局 + 关键模块单文件」双口径判定。
      // 必须传相对路径：绝对路径会让 Node 无法识别测试文件，覆盖率表格会混入 scripts/ 与 tests/ 自身
      ...listTestFiles(join(projectRoot, 'tests')).map((file) => relative(projectRoot, file)),
    ],
    { cwd: projectRoot, encoding: 'utf8' }
  );

  const output = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
  console.log(output.trim());
  if (result.status !== 0) {
    console.error(`\n✗ 测试或覆盖率门槛未通过（exit ${result.status}）`);
    process.exit(1);
  }

  const { overall, files } = parseCoverageReport(output);
  if (!overall) {
    console.error('✗ 无法解析覆盖率报告，请检查 Node 版本是否 ≥ 22.8');
    process.exit(1);
  }

  let failed = false;
  console.log(
    `\n全局：lines ${overall.lines}% / branches ${overall.branches}% / functions ${overall.functions}%`
  );
  if (belowThreshold(overall)) {
    failed = true;
    console.error('✗ 全局覆盖率低于门槛');
  }

  for (const modulePath of KEY_MODULES) {
    if (!existsSync(resolve(projectRoot, modulePath))) {
      console.log(`- ${modulePath}：skipped（尚未实现）`);
      continue;
    }
    const entry = files.get(modulePath);
    if (!entry) {
      failed = true;
      console.error(`✗ ${modulePath}：未出现在覆盖率报告中`);
      continue;
    }
    const status = belowThreshold(entry) ? '✗' : '✓';
    console.log(
      `${status} ${modulePath}：lines ${entry.lines}% / branches ${entry.branches}% / functions ${entry.functions}%`
    );
    if (belowThreshold(entry)) failed = true;
  }

  if (failed) {
    console.error('\n✗ 覆盖率门禁未通过');
    process.exit(1);
  }
  console.log('\n✓ 覆盖率门禁通过');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
