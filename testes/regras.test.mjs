// node testes/regras.test.mjs: percorre as 3.628.800 ordens possíveis.
import assert from 'node:assert';
import { ITENS, IDS, MESA, avaliar } from '../js/regras.js';
assert.deepEqual([...MESA].sort(), [...IDS].sort());
for (const i of Object.values(ITENS)) for (const d of [...i.precisa, ...(i.evita || [])]) assert(i.falta[d]);
const placar = Array(11).fill(0); const vitorias = [];
(function rec(ordem, set, pts) {
  if (ordem.length === 10) { placar[pts]++; if (pts === 10) vitorias.push([...ordem]); return; }
  for (const id of IDS) if (!set.has(id)) {
    const c = avaliar(id, set).certo;
    set.add(id); ordem.push(id); rec(ordem, set, pts + c); ordem.pop(); set.delete(id);
  }
})([], new Set(), 0);
assert.equal(vitorias.length, 1);
assert.notDeepEqual(vitorias[0], MESA);
console.log('Única ordem vencedora:', vitorias[0].join(' → '));
console.log('Ordens por pontuação:', placar.join(', '));
