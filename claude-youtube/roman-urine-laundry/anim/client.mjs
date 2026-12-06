// A small MCP client in plain Node (no packages): starts the animation server over stdio, shakes hands, and
// lists or calls its tools. It is how the server is tested, and an example of driving it from JavaScript.
//
//   node anim/client.mjs                          # handshake, the tool list, status
//   node anim/client.mjs call status
//   node anim/client.mjs call fuller_action '{"action": "walk", "seconds": 0.5, "out_dir": "out/mcp_test/walk"}'
//
// ANIM_PYTHON names the Python that has mcp and bpy (default /opt/anim/venv/bin/python).
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const py = process.env.ANIM_PYTHON || '/opt/anim/venv/bin/python';
const server = spawn(py, ['-m', 'anim.server'], { cwd: root, stdio: ['pipe', 'pipe', 'inherit'] });

let buffer = '';
let nextId = 1;
const waiting = new Map();
server.stdout.on('data', (chunk) => {
  buffer += chunk;
  let i;
  while ((i = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, i).trim();
    buffer = buffer.slice(i + 1);
    if (!line) continue;
    const msg = JSON.parse(line);
    if (msg.id !== undefined && waiting.has(msg.id)) {
      const { ok, fail } = waiting.get(msg.id);
      waiting.delete(msg.id);
      msg.error ? fail(new Error(JSON.stringify(msg.error))) : ok(msg.result);
    }
  }
});

function request(method, params) {
  const id = nextId++;
  server.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  return new Promise((ok, fail) => waiting.set(id, { ok, fail }));
}
function notify(method, params) {
  server.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
}
function show(result) {
  for (const c of result.content || []) console.log(c.type === 'text' ? c.text : c);
  if (result.isError) process.exitCode = 1;
}

const init = await request('initialize', {
  protocolVersion: '2025-06-18',
  capabilities: {},
  clientInfo: { name: 'anim-client', version: '1.0' },
});
notify('notifications/initialized', {});
console.error(`connected to ${init.serverInfo.name} (protocol ${init.protocolVersion})`);

const [cmd, tool, args] = process.argv.slice(2);
if (cmd === 'call') {
  show(await request('tools/call', { name: tool, arguments: args ? JSON.parse(args) : {} }));
} else {
  const { tools } = await request('tools/list', {});
  for (const t of tools) console.log(`${t.name}: ${(t.description || '').split('\n')[0]}`);
  show(await request('tools/call', { name: 'status', arguments: {} }));
}
server.stdin.end();
server.kill();
