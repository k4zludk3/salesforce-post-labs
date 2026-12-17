// Shared by all demos: runs the Salesforce CLI and makes sure the org is the right one.
import { spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ALIAS = 'post-labs';
export const API = 'v68.0';
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// Arguments must not have spaces: on Windows the CLI is a .cmd file and needs a shell.
export function sf(args, { show = false } = {}) {
  const bad = args.find((a) => !/^[\w@.:/=,-]+$/.test(a));
  if (bad) throw new Error(`Argument not allowed: ${bad}`);
  const r = spawnSync(['sf', ...args].join(' '), {
    cwd: ROOT,
    shell: true,
    encoding: 'utf8',
    stdio: show ? 'inherit' : 'pipe',
    env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0', SF_SKIP_NEW_VERSION_CHECK: 'true' },
  });
  return { ok: r.status === 0, out: r.stdout ?? '', err: r.stderr ?? '' };
}

const json = (text) => {
  const i = text.search(/[[{]/);
  try { return i < 0 ? null : JSON.parse(text.slice(i)); } catch { return null; }
};

export function query(file) {
  const r = sf(['data', 'query', '--file', file, '--target-org', ALIAS, '--json']);
  const records = json(r.out)?.result?.records;
  if (!records) throw new Error(`The query in ${file} failed.\n${r.out}${r.err}`);
  return records;
}

// One REST call with the login of the CLI. Returns the HTTP status and the body.
let calls = 0;
export function rest(method, path, bodyFile) {
  const r = sf(['api', 'request', 'rest', `/services/data/${API}/${path}`, '--method', method,
    '--body', `@${bodyFile}`, '--include', '--target-org', ALIAS]);
  const raw = r.out + '\n' + r.err;
  mkdirSync(join(ROOT, '.local'), { recursive: true });
  writeFileSync(join(ROOT, '.local', `call-${++calls}.txt`), `${method} ${path}\n\n${raw}`);
  const status = Number(/HTTP\/[\d.]+\s+(\d{3})/.exec(raw)?.[1] ?? 0);
  const lines = r.out.split(/\r?\n/);
  const start = lines.findIndex((l) => /^\s*[[{]/.test(l));
  const body = start < 0 ? null : json(lines.slice(start).join('\n'));
  if (!status) throw new Error(`No HTTP status in the answer. See .local/call-${calls}.txt`);
  return { status, body: Array.isArray(body) ? body[0] : body };
}

// Stops unless the alias points to a Developer Edition org and you confirm it.
export async function useDemoOrg() {
  if (!sf(['--version']).ok) throw new Error('Salesforce CLI not found. Install it: https://developer.salesforce.com/tools/salesforcecli');
  const check = () => sf(['data', 'query', '--file', 'scripts/org.soql', '--target-org', ALIAS, '--json']);
  let r = check();
  if (!r.ok) {
    console.log(`No working login for the alias "${ALIAS}". The browser opens now.`);
    console.log('Log in to your PERSONAL Developer Edition org. Never a client or company org.\n');
    if (!sf(['org', 'login', 'web', '--alias', ALIAS], { show: true }).ok) throw new Error('The login did not finish.');
    r = check();
  }
  const org = json(r.out)?.result?.records?.[0];
  if (!org) throw new Error(`Could not read the org.\n${r.out}${r.err}`);
  if (org.OrganizationType !== 'Developer Edition' || org.IsSandbox) {
    throw new Error(`Stopped. "${ALIAS}" is ${org.IsSandbox ? 'a sandbox' : org.OrganizationType}, not a Developer Edition org. Nothing was changed.\nRemove this login with: sf org logout --target-org ${ALIAS}`);
  }
  console.log(`Org: ${org.Name} (${org.OrganizationType}), alias ${ALIAS}`);
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question('Is this your personal demo org? Type yes to continue: ');
  rl.close();
  if (answer.trim().toLowerCase() !== 'yes') throw new Error('Stopped by you. Nothing was changed.');
  return org;
}
