import { randomBytes } from 'node:crypto';

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const bytes = randomBytes(20);
const bits = [...bytes]
  .map((value) => value.toString(2).padStart(8, '0'))
  .join('');
let seed = '';

for (let index = 0; index < bits.length; index += 5) {
  seed += alphabet[Number.parseInt(bits.slice(index, index + 5), 2)];
}

process.stdout.write(`${seed}\n`);
