import {spawnSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

function archivedRevision(root) {
  try {
    const stamp = readFileSync(join(root, 'REVISION'), 'utf8').replace(/\r?\n$/, '');
    if (/^[a-f0-9]{7}(?:（有未提交改动）)?$/i.test(stamp)) return stamp;
  } catch { /* Older archives have no revision stamp. */ }
  return '无本地提交信息';
}

export function revision(root) {
  // An extracted project may sit inside an unrelated checkout. Pin both
  // paths and keep status from writing a refreshed index or using a hook's index.
  if (!existsSync(join(root, '.git'))) return archivedRevision(root);
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
  const git = (...args) => spawnSync('git', [
    '--no-optional-locks', '--git-dir=.git', '--work-tree=.', ...args,
  ], {cwd: root, env, encoding: 'utf8', windowsHide: true, timeout: 2500, stdio: ['ignore', 'pipe', 'ignore']});

  const head = git('rev-parse', '--short=7', '--verify', 'HEAD');
  if (head.error) return archivedRevision(root);
  const status = git('status', '--porcelain', '--untracked-files=normal');
  if (head.status !== 0 && status.status !== 0) return archivedRevision(root);
  if (head.status !== 0) return '暂无提交' + (status.stdout ? '（有未提交改动）' : '');
  const commit = head.stdout.trim().slice(0, 7);
  if (!/^[a-f0-9]{7}$/i.test(commit)) return archivedRevision(root);
  if (status.status !== 0) return commit + '（状态未知）';
  return commit + (status.stdout ? '（有未提交改动）' : '');
}

export function exportVersion(root) {
  let version = '版本未知';
  try {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    if (typeof pkg.version === 'string' && pkg.version.trim()) version = 'v' + pkg.version.trim();
  } catch { /* A missing version must not block an export. */ }
  return version + ' · ' + revision(root);
}
