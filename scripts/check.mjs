import { cp, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));

function npm(args, cwd = root) {
  const cli = process.env.npm_execpath;
  const result = cli
    ? spawnSync(process.execPath, [cli, ...args], { cwd, stdio: 'inherit', env: process.env })
    : spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, {
        cwd,
        stdio: 'inherit',
        env: process.env,
      });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`npm ${args.join(' ')} が失敗しました（${result.signal ?? result.status}）。`);
}

async function check() {
  if (Number(process.versions.node.split('.')[0]) < 24)
    throw new Error('検証にはNode.js 24以上が必要です。');
  npm(['test']);
  npm(['run', 'lint', '--', '--max-warnings', '0']);
  npm(['run', 'typecheck']);

  // Keep the dev server's .next directory intact. Build only project sources,
  // with installed dependencies shared by symlink; webpack supports this layout.
  const buildRoot = await mkdtemp(join(tmpdir(), 'tarkov-push-check-'));
  try {
    const sources = [
      'app',
      'src',
      'public',
      'data',
      'package.json',
      'package-lock.json',
      'next.config.ts',
      'tsconfig.json',
      'postcss.config.mjs',
    ];
    for (const source of sources)
      await cp(join(root, source), join(buildRoot, source), { recursive: true });
    await symlink(
      join(root, 'node_modules'),
      join(buildRoot, 'node_modules'),
      process.platform === 'win32' ? 'junction' : 'dir',
    );
    npm(['run', 'build', '--', '--webpack'], buildRoot);
  } finally {
    await rm(buildRoot, { recursive: true, force: true });
  }
}

check().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
