import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
const children = [];
const localKey = existsSync('.env') && /^OPENAQ_API_KEY=.+/m.test(readFileSync('.env', 'utf8'));
if ((localKey || process.env.OPENAQ_API_KEY) && process.env.REFRESH_FORECAST !== 'off') {
  let active = false;
  const poll = () => {
    if (active) return;
    active = true;
    const worker = spawn('python', ['-m', 'src.lambda.handler'], {
      stdio: 'inherit', windowsHide: true, env: { ...process.env, TABLE_NAME: '' },
    });
    worker.on('error', () => console.warn('Monitor comparison needs Python and config/requirements.txt.'));
    worker.on('close', () => { active = false; });
  };
  poll();
  setInterval(poll, JSON.parse(readFileSync('config/city.yaml')).poll_minutes * 60000).unref();
}
for (const target of ['dev:api', 'dev:web']) {
  const child = spawn(process.execPath, [process.env.npm_execpath, 'run', target], {
    stdio: 'inherit',
    windowsHide: true,
  });
  children.push(child);
  child.on('exit', (code) => {
    if (code) process.exitCode = code;
    for (const other of children) if (other !== child && other.exitCode === null) other.kill();
  });
}
