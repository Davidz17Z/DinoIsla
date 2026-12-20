// Compila y compara dist/ con los HTML de originales/ byte a byte.
// Sirve para comprobar que la separación (o una reorganización) no cambió nada del juego.
// Si se modificó el juego a propósito, lo normal es que salga "distinto".
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
execFileSync(process.execPath, [path.join(raiz, 'herramientas/compilar.mjs')], {stdio: 'inherit'});
const hash = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
let iguales = true;
for (const f of ['Mewtwo-PC-Clasico.html', 'Mewtwo-Movil-Clasico.html']) {
  const a = hash(path.join(raiz, 'dist', f)), b = hash(path.join(raiz, 'originales', f));
  console.log(`${f}: ${a === b ? 'idéntico al original' : 'distinto del original'}`);
  iguales &&= a === b;
}
process.exit(iguales ? 0 : 1);
