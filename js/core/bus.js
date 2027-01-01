// Tiny event bus. Handlers that throw are reported, never fatal.
export function createBus() {
  const m = new Map();
  return {
    on(n, f) { let a = m.get(n); if (!a) m.set(n, a = []); a.push(f); return () => { const i = a.indexOf(f); if (i >= 0) a.splice(i, 1); }; },
    emit(n, d) { const a = m.get(n); if (a) for (let i = a.length - 1; i >= 0; i--) try { a[i](d); } catch (e) { console.error('[bus] ' + n, e); } },
  };
}
