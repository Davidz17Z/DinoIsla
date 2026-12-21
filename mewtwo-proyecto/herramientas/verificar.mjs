// Compila y compara dist/ byte a byte con HTML de referencia del mismo nombre.
// Uso: node herramientas/verificar.mjs [carpeta]   (por defecto, originales/)
// Sirve para comprobar que una reorganización no cambió nada del juego, o que una integración
// coincide con la compilación de referencia de un paquete (por ejemplo, la de Charmander).
// Si se modificó el juego a propósito, lo normal es que salga "distinto".
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {SALIDAS} from './compilar.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ref = path.resolve(process.argv[2] || path.join(raiz, 'originales'));
const hash = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
let iguales = true;
for (const {archivo} of SALIDAS) {
  const r = path.join(ref, archivo);
  if (!fs.existsSync(r)) { console.log(`${archivo}: no hay referencia en ${ref}`); iguales = false; continue; }
  const a = hash(path.join(raiz, 'dist', archivo)), b = hash(r);
  console.log(`${archivo}: ${a === b ? 'idéntico a la referencia' : 'distinto de la referencia'}`);
  iguales &&= a === b;
}
process.exit(iguales ? 0 : 1);
