// The creator screen must not show two different fan counts without saying what each counts,
// and the copy notice must sit on an opaque background so it never overlaps card text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('public/creator.html', 'utf8');
const js = readFileSync('public/js/creator.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');

test('total line names both games and fans so the script count matches it', () => {
  assert.match(html, /fan games \(<span id="total-fans">/);
  assert.match(js, /total-fans'\)\.textContent = fmt\(s\.r1\.fans\)/);
});

test('script card has a bold heading, not a grey caption', () => {
  assert.match(html, /<h2 class="card-h" id="script-title">Script for your next short<\/h2>/);
});

test('copy notice is opaque and failure copy is positive', () => {
  assert.match(css, /\.toast:not\(:empty\)\{background:var\(--bg\)/);
  assert.doesNotMatch(js, /Copying is blocked/);
  assert.match(js, /builder test games left out/);
});

test('fan view does not mark the Creator menu as the current page', () => {
  assert.match(js, /removeAttribute\('aria-current'\)/);
});

test('a ledger error shows once, in the script card, with one Try again button', () => {
  assert.match(html, /<button class="btn ghost" id="btn-retry" hidden>Try again<\/button>/);
  assert.doesNotMatch(js, /className: 'err'/);
});

test('topic lines skip the numbers the script already says', () => {
  assert.match(js, /script \? lines\.slice\(2\) : lines/);
});
