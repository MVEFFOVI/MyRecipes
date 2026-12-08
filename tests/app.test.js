import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const app = new URL('../app/', import.meta.url);
const files = readdirSync(app, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => `${entry.parentPath}/${entry.name}`.replaceAll('\\', '/').split('/app/').pop().replace(/^\//, ''));

test('offline mezipaměť obsahuje všechny soubory aplikace', () => {
    const worker = readFileSync(new URL('sw.js', app), 'utf8');
    const cached = [...worker.match(/const FILES = \[(.*?)\]/s)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
    assert.deepEqual(cached.filter(f => f !== './').sort(), files.filter(f => f !== 'sw.js').sort());
});

test('kód nikde nevkládá HTML řetězce ani nevyhodnocuje text', () => {
    for (const file of files.filter(f => f.endsWith('.js'))) {
        const code = readFileSync(new URL(file, app), 'utf8');
        assert.doesNotMatch(code, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function/, file);
    }
});
