// Recorded runs, kept on this device: for each road your best full run and your last one, plus the ones you chose to save.
// The list and the recordings are stored apart, because one recording is about a megabyte.
export const ROOM = 30; // saved runs in all
let db = null; const memo = new Map(); // if the browser refuses storage, runs last until the page closes
const open = () => db || (db = new Promise((ok, no) => { const q = indexedDB.open('kansei-tapes', 1); q.onupgradeneeded = () => { q.result.createObjectStore('list', { keyPath: 'id' }); q.result.createObjectStore('film'); }; q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); q.onblocked = () => no(new Error('blocked')); }));
const ask = async (mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction(['list', 'film'], mode), r = f(t.objectStore('list'), t.objectStore('film')); t.oncomplete = () => ok(r && r.result); t.onabort = t.onerror = () => no(t.error); }); };
export async function put(info, film) { try { await ask('readwrite', (l, f) => { l.put(info); f.put(film, info.id); }); memo.delete(info.id); return true; } catch (e) { memo.set(info.id, { info, film }); return false; } }
export async function list(road) { let a = []; try { a = (await ask('readonly', (l) => l.getAll())) || []; } catch (e) {} const m = new Map(a.map((q) => [q.id, q])); for (const q of memo.values()) m.set(q.info.id, q.info); return [...m.values()].filter((q) => !road || q.road === road).sort((x, y) => y.when - x.when); }
export async function film(id) { if (memo.has(id)) return memo.get(id).film; try { return await ask('readonly', (l, f) => f.get(id)); } catch (e) { return null; } }
export async function drop(id) { memo.delete(id); try { await ask('readwrite', (l, f) => { l.delete(id); f.delete(id); }); } catch (e) {} }
