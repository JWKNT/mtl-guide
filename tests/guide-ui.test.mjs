import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const pages = readdirSync(root).filter(name => name.endsWith('.html') && name !== 'index.html');
test('generated contents targets exist and the region remains visible without the optional script', () => {
  assert.equal(pages.length, 14);
  for (const name of pages) {
    const html = readFileSync(new URL(name, root), 'utf8');
    const contents = html.match(/<aside[^>]*id="doc-toc"[^>]*>([\s\S]*?)<\/aside>/);
    assert.ok(contents, name);
    assert.doesNotMatch(contents[0].split('>')[0], /\bhidden\b/);
    for (const [, id] of contents[1].matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`), name);
    assert.match(html, /aria-controls="doc-toc" data-disclosure="\(max-width: 650px\)" hidden/);
  }
});
test('generated enhancements preserve native tables, code, and stylesheet order', () => {
  const index = readFileSync(new URL('index.html', root), 'utf8');
  const stylesheet = index.match(/href="(assets\/styles\.css\?v=[^"]+)"/)?.[1];
  assert.ok(stylesheet, 'the authored index versions the local stylesheet');
  for (const name of pages) {
    const html = readFileSync(new URL(name, root), 'utf8');
    assert.ok(html.includes(`href="${stylesheet}"`), `${name} uses the index stylesheet version`);
    assert.equal((html.match(/<table class="ui-table">/g) || []).length, (html.match(/data-scroll-region aria-label="Reference table"/g) || []).length, name);
    assert.equal((html.match(/<th\b/g) || []).length, (html.match(/<th scope="col">/g) || []).length, name);
    assert.equal((html.match(/<pre\b/g) || []).length, (html.match(/<pre data-copy-code><code/g) || []).length, name);
    assert.ok(html.indexOf('/v2/base.css') < html.indexOf('/v2/components.css'));
    assert.ok(html.indexOf('/v2/components.css') < html.indexOf('assets/styles.css'));
  }
});
test('the workflow folds its duplicate file directory without omitting source links or workflow steps', () => {
  const html = readFileSync(new URL('workflow.html', root), 'utf8');
  const source = readFileSync(new URL('README.md', root), 'utf8');
  const files = html.match(/<section[^>]*id="files"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(files);
  assert.match(files, /<dl class="guide-files">/);
  assert.equal((files.match(/<dt>/g) || []).length, (files.match(/<dd>/g) || []).length);
  assert.match(files, /<details><summary>Files<\/summary>/);
  for (const [, href] of source.split('## Files')[1].split('## Workflow')[0].matchAll(/\]\(([^)]+)\)/g)) {
    assert.ok(files.includes(`href="${href}"`), href);
  }
  const workflow = html.match(/<section[^>]*id="workflow"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.match(workflow, /<h2>Workflow<\/h2>/);
  assert.doesNotMatch(workflow, /<details/);
  assert.equal((workflow.match(/<h3\b/g) || []).length, 9);
});


test('authored and generated pages retain native Home in the existing header', () => {
  for (const name of ['index.html', ...pages]) {
    const html = readFileSync(new URL(name, root), 'utf8');
    assert.equal((html.match(/class="site-home"/g) || []).length, 1, name);
    assert.doesNotMatch(html, /site-home-dock/);
    assert.match(html, /<header class="site-header site-header--identity">[\s\S]*?<span class="site-utility-pair"><a class="site-home"[^>]*aria-label="Home — jehlp.net"[\s\S]*?<\/a><button[^>]*data-theme-toggle/, name);
    assert.ok(html.includes('base.css?v=20261009-reading-folio'), name);
    assert.ok(html.includes('theme.js?v=20260930-header-home'), name);
  }
});


test("navigation hover leaves the shared Home control alone", () => {
  const css = readFileSync(new URL("../assets/styles.css", import.meta.url), "utf8");
  assert.match(css, /\.site-header nav a:not\(\.site-home\):hover/);
  assert.doesNotMatch(css, /\.site-header nav a:hover/);
});


test('mastheads are plain text and generated navigation omits self-links', () => {
  for (const name of ['index.html', ...pages]) {
    const html = readFileSync(new URL(name, root), 'utf8');
    const header = html.match(/<header class="site-header[^>]*>([\s\S]*?)<\/header>/)[1];
    assert.match(header, /<span class="site-title">MTL Guide<\/span>/);
    assert.doesNotMatch(header, /<a[^>]*class="site-title"/);
    assert.ok(!header.includes(`href="${name}"`), name);
    if (name !== 'index.html') assert.match(header, /href="index.html#templates"/);
  }
});


test('article text uses the reading font while controls keep the interface font', () => {
  const css = readFileSync(new URL('../assets/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.doc-content \{ font-family: var\(--reading,/);
  assert.match(css, /\.doc-hero h1 \{ font-family: var\(--reading,/);
  assert.match(css, /\.doc-content :is\(h2, h3, h4, h5, h6, th\) \{ font-family: var\(--reading,/);
  assert.match(css, /\.doc-content :is\(button, input, select, textarea, nav\) \{ font-family: var\(--ui, var\(--serif\)\); \}/);
  assert.match(css, /\.doc-content code \{[^}]*var\(--mono\)/);
});
