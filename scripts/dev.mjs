import { spawn } from 'node:child_process';
const children = [];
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
