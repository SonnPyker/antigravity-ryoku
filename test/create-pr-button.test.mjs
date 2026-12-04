import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { EventEmitter } from 'node:events';
import {
  triggerCreatePrInHost,
  parseGitNumstat,
  inspectWorkspaceChangesAsync,
  performEnvironmentActionApi,
  registerStudioApis,
} from '../sidecars/studio/main.mjs';

test('bundled create-pr skill exists with valid frontmatter and Claude PR workflow steps', () => {
  const skillPath = new URL('../skills/create-pr/SKILL.md', import.meta.url);
  const content = fs.readFileSync(skillPath, 'utf8');
  assert.match(content, /^---\r?\nname:\s*create-pr\r?\n/);
  assert.match(content, /gh pr create/);
  assert.match(content, /--draft/);
});

test('parseGitNumstat sums additions and deletions while skipping binary entries', () => {
  const sample = [
    '132\t40\tsrc/app.js',
    '-\t-\tassets/logo.png',
    '0\t1033\tlegacy/old.js',
    '',
  ].join('\n');
  assert.deepEqual(parseGitNumstat(sample), { additions: 132, deletions: 1073 });
  assert.deepEqual(parseGitNumstat(''), { additions: 0, deletions: 0 });
});

test('inspectWorkspaceChangesAsync computes diff stats and parses gh pr view output', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ryoku-pr-changes-'));
  try {
    const fakeExecFile = (cmd, args, _opts, cb) => {
      if (cmd === 'git' && args[0] === 'rev-parse') {
        return cb(null, 'true\n');
      }
      if (cmd === 'git' && args[0] === 'status') {
        return cb(null, ' M src/a.js\n?? src/new.js\n');
      }
      if (cmd === 'git' && args[0] === 'diff') {
        return cb(null, '132\t1073\tsrc/a.js\n');
      }
      if (cmd === 'gh' && args[0] === 'pr') {
        return cb(
          null,
          JSON.stringify({
            number: 72,
            title: 'Add Best Friend Dreamity',
            url: 'https://github.com/SonnPyker/Dream/pull/72',
            state: 'MERGED',
            isDraft: false,
          })
        );
      }
      return cb(new Error('unexpected command'));
    };

    const res = await inspectWorkspaceChangesAsync(dir, {
      branch: 'feat/dreamity',
      forceRefresh: true,
      execFileFn: fakeExecFile,
    });
    assert.equal(res.isGitRepo, true);
    assert.equal(res.additions, 132);
    assert.equal(res.deletions, 1073);
    assert.equal(res.changedFiles, 2);
    assert.equal(res.hasChanges, true);
    assert.deepEqual(res.pr, {
      number: 72,
      title: 'Add Best Friend Dreamity',
      url: 'https://github.com/SonnPyker/Dream/pull/72',
      state: 'MERGED',
      isDraft: false,
    });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('triggerCreatePrInHost sends payload over CDP and stops immediately on draft_present', async () => {
  const calls = [];
  const fakeCdp = {
    readActivePorts: () => [9222],
    listPages: async () => [
      { webSocketDebuggerUrl: 'ws://win-1', url: 'http://localhost/c/convo-1' },
      { webSocketDebuggerUrl: 'ws://win-2', url: 'http://localhost/c/convo-2' },
    ],
    isAntigravityPageTarget: () => true,
    CdpSession: {
      connect: async (wsUrl) => ({
        evaluate: async (expr) => {
          calls.push({ wsUrl, expr });
          if (wsUrl === 'ws://win-1') {
            return { ok: false, action: 'draft_present', reason: 'draft_present' };
          }
          return { ok: true, action: 'create_pr' };
        },
        close: () => {},
      }),
    },
  };

  const blocked = await triggerCreatePrInHost(
    { conversationId: 'convo-1', draft: false, autoSend: true },
    { cdpClient: fakeCdp }
  );
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'draft_present');
  assert.equal(calls.length, 1);
  assert.match(calls[0].expr, /triggerCreatePrSkill/);
  assert.match(calls[0].expr, /"skillName":"create-pr"/);
  assert.match(calls[0].expr, /"autoSend":true/);
});

test('performEnvironmentActionApi open-pr validates PR URL against allowed repository prefixes', async () => {
  const spawned = [];
  const fakeSpawn = (cmd, args) => {
    spawned.push({ cmd, args });
    const ee = new EventEmitter();
    ee.unref = () => {};
    process.nextTick(() => ee.emit('exit', 0));
    return ee;
  };

  const okRes = await performEnvironmentActionApi(
    { action: 'open-pr', url: 'https://github.com/SonnPyker/Dream/pull/72' },
    {
      allowedUrls: ['https://github.com/SonnPyker/Dream'],
      spawnFn: fakeSpawn,
      platform: 'win32',
    }
  );
  assert.equal(okRes.ok, true);
  assert.equal(spawned.length, 1);
  assert.deepEqual(spawned[0].args, ['https://github.com/SonnPyker/Dream/pull/72']);

  const foreignRes = await performEnvironmentActionApi(
    { action: 'open-pr', url: 'https://github.com/other/repo/pull/72' },
    {
      allowedUrls: ['https://github.com/SonnPyker/Dream'],
      spawnFn: fakeSpawn,
      platform: 'win32',
    }
  );
  assert.equal(foreignRes.ok, false);
  assert.equal(foreignRes.error, 'url_not_allowed');

  const invalidRes = await performEnvironmentActionApi(
    { action: 'open-pr', url: 'https://github.com/SonnPyker/Dream/issues/72' },
    {
      allowedUrls: ['https://github.com/SonnPyker/Dream'],
      spawnFn: fakeSpawn,
      platform: 'win32',
    }
  );
  assert.equal(invalidRes.ok, false);
  assert.equal(invalidRes.error, 'invalid_url');
});

test('Studio registers POST /api/pr/create and renders Changes + Create PR controls cleanly', () => {
  const routes = new Map();
  registerStudioApis({
    api(route, _handler, method) {
      routes.set(route, method);
    },
  });
  assert.equal(routes.get('/api/pr/create'), 'POST');

  const html = fs.readFileSync(new URL('../sidecars/studio/index.html', import.meta.url), 'utf8');
  assert.match(html, /id="cd-changes-section"\s+hidden/);
  assert.match(html, /id="cd-changes-row"\s+hidden/);
  assert.match(html, /id="cd-pr-split"\s+hidden/);
  assert.match(html, /id="btn-create-pr"/);
  assert.match(html, /id="btn-create-pr-menu"/);
  assert.match(html, /prSplitEl\.hidden = !hasDiff/);
  assert.match(html, /apiFetch\('\/api\/pr\/create'/);

  const scriptStart = html.lastIndexOf('<script>');
  const scriptEnd = html.lastIndexOf('</script>');
  assert.ok(scriptStart > 0 && scriptEnd > scriptStart);
  assert.doesNotThrow(() => new vm.Script(html.slice(scriptStart + '<script>'.length, scriptEnd)));

  const runtime = fs.readFileSync(new URL('../src/ui-runtime.js', import.meta.url), 'utf8');
  assert.match(runtime, /function triggerCreatePrSkill\(/);
  assert.match(runtime, /triggerCreatePrSkill\(scopeEl, opts\)/);
  assert.doesNotThrow(() => new vm.Script(runtime));
});
