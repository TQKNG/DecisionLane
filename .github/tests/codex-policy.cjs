const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const files = [
  'docs/coding-standards.md',
  'docs/reviews/CODE_REVIEW.md',
  'docs/reviews/REVIEW_REPORTING.md',
  'docs/reviews/SECURITY_REVIEW.md',
];
const sha = 'a'.repeat(40);
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

async function runPolicy(t, options = {}) {
  const workflow = (await fs.readFile(path.join(__dirname, '../workflows/codex-review.yml'), 'utf8')).replaceAll('\r\n', '\n');
  const step = workflow.split('      - name: Load centralized review instructions\n')[1];
  assert.ok(step, 'central policy download step exists');
  const script = step.split('          script: |\n')[1].split('\n        env:')[0]
    .split('\n').map(line => line.slice(12)).join('\n');
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'codex-policy-test-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const requests = [];
  const outputs = {};
  const github = { rest: { git: {
    getRef: async args => {
      assert.deepEqual(args, { owner: 'TQKNG', repo: 'khanh-agent-workspace', ref: 'heads/main' });
      return { data: { object: { sha, type: 'commit' } } };
    },
    getCommit: async args => {
      assert.equal(args.commit_sha, sha);
      return { data: { tree: { sha: 'b'.repeat(40) } } };
    },
    getTree: async args => {
      assert.equal(args.tree_sha, 'b'.repeat(40));
      assert.equal(args.recursive, '1');
      return { data: { truncated: options.truncated, tree: files.map((file, index) => ({
        path: file, type: 'blob', mode: index === 0 && options.symlink ? '120000' : '100644',
      })) } };
    },
  }, repos: {
    getContent: async args => {
      requests.push(args);
      assert.ok(files.includes(args.path), 'never request unrelated private content');
      assert.equal(args.ref, sha, 'all files use one immutable policy revision');
      const content = options.content ?? '# Policy\n[Reporting](REVIEW_REPORTING.md)\n';
      return { data: { type: options.type ?? 'file', encoding: 'base64',
        content: Buffer.from(options.empty ? '' : content).toString('base64') } };
    },
  } } };
  const wrappedFs = { ...fs, writeFile: async (destination, ...args) => {
    await fs.writeFile(destination, ...args);
    if (options.extra && destination.endsWith('SECURITY_REVIEW.md')) {
      const root = path.dirname(path.dirname(path.dirname(destination)));
      if (options.extra === '.git') await fs.mkdir(path.join(root, '.git'));
      else if (options.extra === 'linked') await fs.symlink(os.tmpdir(), path.join(root, 'linked'), 'junction');
      else await fs.writeFile(path.join(root, options.extra), 'unrelated private content');
    }
  } };
  const execute = new AsyncFunction('require', 'github', 'core', 'process', script);
  const core = { setOutput: (key, value) => { outputs[key] = value; }, info: () => {} };
  const promise = execute(name => name === 'node:fs/promises' ? wrappedFs : require(name),
    github, core, { env: { RUNNER_TEMP: directory, POLICY_TOKEN_PRESENT: options.missingToken ? '' : 'true' } });
  return { promise, requests, outputs };
}

test('materializes only four policy files at one commit, without Git metadata', async t => {
  const result = await runPolicy(t);
  await result.promise;
  assert.deepEqual(result.requests.map(request => request.path), files);
  assert.equal(result.outputs.sha, sha);
  for (const file of files) assert.ok(await fs.readFile(path.join(result.outputs.directory, file), 'utf8'));
  await assert.rejects(fs.access(path.join(result.outputs.directory, '.git')));
  await assert.rejects(fs.access(path.join(result.outputs.directory, 'docs/private.md')));
});

for (const extra of ['private.md', '.git', 'linked']) {
  test(`rejects unexpected bundle entry ${extra}`, async t => {
    const result = await runPolicy(t, { extra });
    await assert.rejects(result.promise, /Unexpected policy bundle entry/);
    assert.deepEqual(result.outputs, {}, 'no artifact path is published on failure');
  });
}

test('rejects references outside the policy allowlist', async t => {
  const result = await runPolicy(t, { content: '[Private notes](../../private.md)' });
  await assert.rejects(result.promise, /Unapproved policy dependency/);
});

test('rejects a symlink before the Contents API can follow it', async t => {
  const result = await runPolicy(t, { symlink: true });
  await assert.rejects(result.promise, /Policy path is not a regular document/);
  assert.deepEqual(result.requests, []);
  assert.deepEqual(result.outputs, {});
});

test('rejects a truncated policy tree before downloading documents', async t => {
  const result = await runPolicy(t, { truncated: true });
  await assert.rejects(result.promise, /truncated policy tree/);
  assert.deepEqual(result.requests, []);
});

test('rejects nested Markdown labels pointing outside the policy allowlist', async t => {
  const result = await runPolicy(t, { content: '[Notes [private]](../../private.md)' });
  await assert.rejects(result.promise, /Unapproved policy dependency/);
});

test('rejects reference-style dependencies outside the policy allowlist', async t => {
  const result = await runPolicy(t, { content: 'Read [requirements][extra].\n\n[extra]: ../../private.md' });
  await assert.rejects(result.promise, /Unapproved policy dependency/);
});

test('accepts reference-style links within the policy allowlist', async t => {
  const result = await runPolicy(t, { content: 'Read [report][].\n\n[report]: <REVIEW_REPORTING.md>' });
  await result.promise;
});

test('permits the review policies to reference their required coding standards', async t => {
  const result = await runPolicy(t, { content: '[Coding standards](../coding-standards.md)' });
  await result.promise;
});

for (const options of [{ empty: true }, { type: 'symlink' }, { type: 'dir' }, { missingToken: true }]) {
  test(`fails closed for invalid policy input ${JSON.stringify(options)}`, async t => {
    const result = await runPolicy(t, options);
    await assert.rejects(result.promise);
    assert.deepEqual(result.outputs, {});
  });
}

test('Home Repo token is confined to preparation job with no PR checkout or Codex', async () => {
  const workflow = await fs.readFile(path.join(__dirname, '../workflows/codex-review.yml'), 'utf8');
  const preparation = workflow.split('  prepare_policy:')[1].split('\n  codex:')[0];
  const reviewJobs = workflow.split('\n  codex:')[1];
  assert.doesNotMatch(preparation, /uses: actions\/checkout|uses: openai\/codex-action/);
  assert.doesNotMatch(reviewJobs, /CODEX_REVIEW_INSTRUCTIONS_TOKEN|sparse-checkout/);
  assert.match(reviewJobs, /permission-profile: ':read-only'/);
});

test('the Codex Action explicitly selects GPT-6 Sol', async () => {
  const workflow = (await fs.readFile(path.join(__dirname, '../workflows/codex-review.yml'), 'utf8')).replaceAll('\r\n', '\n');
  assert.match(workflow, /uses: openai\/codex-action@[^\n]+\n        with:\n(?: {10}[^\n]*\n)*? {10}model: gpt-6-sol\n/);
});
