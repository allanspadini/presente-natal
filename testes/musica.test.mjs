// node testes/musica.test.mjs: melodia e acompanhamento precisam ter a mesma duração.
import assert from 'node:assert';
globalThis.localStorage = { getItem: () => null }; globalThis.document = { addEventListener() {} };
const { CANCOES } = await import('../js/som.js');
for (const c of CANCOES) { const s = (l) => l.reduce((a, [, d]) => a + d, 0); assert.equal(s(c.notas), s(c.acordes)); console.log(s(c.notas), 'tempos,', (s(c.notas) * c.tempo).toFixed(0) + ' s'); }
