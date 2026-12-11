// JSON-file store. One in-memory state object, saved to data/db.json after each change.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSeed } from './seed.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const file = path.join(dir, 'db.json');
let state = null;

export function db() {
  if (!state) {
    try { state = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { state = buildSeed(); save(); }
  }
  return state;
}

let timer = null;
export function save() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(state, null, 1));
  }, 50);
}

export function resetToSeed() {
  state = buildSeed();
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(state, null, 1));
  return state;
}

let actSeq = 0;
// kind: perceive | decide | act | queued | approved | rejected | fallback | done | event | error
export function log(entry) {
  const s = db();
  s.activity.unshift({ id: `A${Date.now()}${actSeq++}`, ts: Date.now(), clock: s.clock, mode: 'system', ...entry });
  if (s.activity.length > 200) s.activity.length = 200;
  save();
}
