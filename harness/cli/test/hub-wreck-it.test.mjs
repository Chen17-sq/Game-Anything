import { createHash } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { playableIdentity } from '../lib/blind.mjs';
import { gameHeaders } from '../../../gamehub/policy.mjs';
import { bindLaunchReadiness } from '../../../gamehub/launch-catalog.mjs';

test('only the reviewed WRECK IT! build can compile its bundled physics module', () => {
  const root = fileURLToPath(new URL('../../../games/wreck-it/', import.meta.url));
  const manifest = JSON.parse(readFileSync(root + 'ga.json'));
  const html = readFileSync(root + manifest.entry, 'utf8');
  const digest = playableIdentity(root, manifest).digest;
  const hubOrigin = 'https://hub.example.org';
  const policy = (id, buildDigest) => bindLaunchReadiness(html, gameHeaders(hubOrigin),
    { id, buildDigest, hubOrigin }).headers['Content-Security-Policy'];
  const approved = policy(manifest.id, digest);
  assert.match(approved, /script-src [^;]*'wasm-unsafe-eval'/);
  assert.doesNotMatch(approved, /'unsafe-eval'|'unsafe-inline'/);
  assert.match(approved, /connect-src 'self' blob:;/);
  assert.doesNotMatch(policy('other', digest), /wasm-unsafe-eval/);
  assert.doesNotMatch(policy(manifest.id, 'sha256:' + '0'.repeat(64)), /wasm-unsafe-eval/);
  const modules = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)];
  assert.equal(modules.length, 1);
  const hash = "'sha256-" + createHash('sha256').update(modules[0][1]).digest('base64') + "'";
  assert.ok(approved.includes(hash));
  assert.ok(!policy('other', digest).includes(hash));
  assert.ok(!policy(manifest.id, 'sha256:' + '0'.repeat(64)).includes(hash));
});
