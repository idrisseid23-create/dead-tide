// Kinds that first matter after Night 1. Placeholders that do nothing harmful until their night is built.
const idle = (hp, model) => ({ hp, model, start(e, api) { api.go(e, 'wait'); }, step(e, dt, api) { if (e.t > 20) api.remove(e); } });
export const grabber = idle(80, null), hermit = idle(160, 'hermit'), bloated = idle(140, 'bloated'), tangle = idle(600, 'tangle'), passenger = idle(120, 'passenger'), diver = idle(400, 'diver'), crowe = idle(9999, 'crowe');
