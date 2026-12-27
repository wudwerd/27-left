// Run with node --test scripts/test-render.mjs. No network or npm packages required.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, cpSync, rmSync, readFileSync, writeFileSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

test('Render publishes both landing URLs and validates links before replacing the site', t => {
  const repo = fileURLToPath(new URL('../', import.meta.url));
  const root = mkdtempSync(join(tmpdir(), '27left-check-'));
  t.after(() => rmSync(root, {recursive:true, force:true}));
  const skip = new Set(['dist', '.git', 'node_modules']);
  cpSync(repo, root, {recursive:true, filter:file => !skip.has(basename(file))});
  const path = name => join(root, name);
  const read = name => readFileSync(path(name), 'utf8');
  const build = (hostname = 'test-landing.onrender.com') => spawnSync(process.execPath, ['scripts/build-render.mjs'], {
    cwd:root, encoding:'utf8', env:{...process.env, RENDER_EXTERNAL_HOSTNAME:hostname}
  });
  writeFileSync(path('iphone/.local.js'), 'private');
  const success = build();
  assert.equal(success.status, 0, success.stderr);
  for (const landing of ['dist/index.html', 'dist/iphone/index.html']) {
    const html = read(landing);
    for (const id of ['support', 'mac', 'ipad']) {
      assert.ok(html.includes('href="/support.html#'+id+'"'));
      assert.ok(read('dist/support.html').includes('id="'+id+'"'));
    }
    assert.ok(html.includes('href="https://wudwerd.github.io/27-left/touchdown/'));
    assert.ok(html.includes('href="/christmas/?ct=pilot26#pilot"'));
    assert.ok(html.includes('Free on iPhone &amp; iPad'));
    assert.ok(html.includes('href="#cessna"') && html.includes('id="cessna"'));
    assert.ok(html.includes('ct=web-cessna&amp;mt=8'));
    assert.ok(html.includes('href="/press/"'));
    assert.doesNotMatch(html, /1\.4 includes|on 23 Dec/);
    assert.ok(html.includes('href="/privacy.html"'));
    assert.ok(html.includes('rel="canonical" href="https://test-landing.onrender.com/"'));
    assert.ok(html.includes('content="https://test-landing.onrender.com/iphone/'));
    assert.ok(html.includes('src="/iphone/'));
  }
  const press = read('dist/press/index.html');
  assert.match(press, /Cessna 172S over Bloxham/);
  assert.ok(press.includes('href="/iphone/cessna-LICENSE.txt"'));
  assert.ok(press.includes('href="/iphone/cessna-bloxham.jpg"'));
  for (const asset of ['iphone/cessna-bloxham.jpg','iphone/cessna-LICENSE.txt',
    'press/media/kai-tak-747.gif','press/media/27-LEFT-press-screenshots.zip']) {
    assert.ok(existsSync(path('dist/'+asset)), asset);
  }
  assert.ok(read('dist/privacy.html').includes('https://render.com/privacy'));
  assert.ok(read('dist/replay/index.html').includes('location.replace("https://wudwerd.github.io/27-left/replay/"+location.hash)'));
  for (const name of ['scripts', 'iphone/.local.js', '.git']) assert.ok(!existsSync(path('dist/'+name)));
  const go = read('dist/go/index.html');
  assert.ok(go.includes('href="https://wudwerd.github.io/27-left/spot/"'));
  assert.ok(go.includes('href="/support.html#mac"'));
  assert.ok(go.includes('src="/go/route.js"'));
  const original = read('dist/index.html');
  const source = read('iphone/index.html');
  const marker = 'dist/previous-release';
  writeFileSync(path(marker), 'intact');
  for (const bad of ['', 'broken.example.org', 'site.onrender.com/extra']) {
    assert.match(build(bad).stderr, /Set RENDER_EXTERNAL_HOSTNAME/);
  }
  for (const [broken, cause] of [
    [source.replaceAll('../#support','../#missing'), /Check support link/],
    [source+'<a href="../#deleted">Test</a>',/missing support.html#deleted/],
    [source+'<a href="../fly/#27L1-12-00000-091-99">Test</a>',/invalid Flight Club target/],
    [source+'<img src="missing.jpg">',/missing iphone\/missing.jpg/]
  ]) {
    writeFileSync(path('iphone/index.html'),broken);
    const failure = build();
    assert.notEqual(failure.status, 0);
    assert.match(failure.stderr, cause);
    assert.equal(read('dist/index.html'),original);
    assert.equal(read(marker),'intact');
  }
});
