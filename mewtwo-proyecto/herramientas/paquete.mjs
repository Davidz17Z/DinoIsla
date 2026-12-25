// Crea dist/Proyecto-para-IA.zip: el proyecto completo (código, base de datos, editor, herramientas, instrucciones) y los HTML
// recién compilados, para pasárselo a otra IA (por ejemplo, Astra) y que trabaje sobre lo mismo. Ver PARA-IA.md.
// Uso: node herramientas/paquete.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
execFileSync(process.execPath, [path.join(raiz, 'herramientas', 'compilar.mjs')], {stdio: 'inherit'});

const INCLUYE = ['PARA-IA.md', 'Claude-para-Astra-Paso-6.md', 'Claude-para-Astra-Paso-9.md', 'PLAN-BASE-SOLIDA.md', 'INTERFAZ-PERSONAJES.md', 'CAMBIOS.md', 'LEEME.md', 'package.json', 'src', 'aventura', 'datos', 'privado', 'editor', 'herramientas', 'android', 'pc', 'modelado', 'vendor', 'otros',
  'dist/Charmander-PC.html', 'dist/Charmander-Movil.html', 'dist/Aventura-PC.html', 'dist/Aventura-Movil.html', 'dist/Editor-Datos.html'];
const archivos = [];
const recorre = rel => {
  const f = path.join(raiz, rel);
  if (!fs.existsSync(f) || /^privado\/firma$|^android\/(\.gradle|build|local\.properties|app\/build|app\/src\/main\/assets)$|^pc\/(juego|bin|obj)$/.test(rel)) return;   // ni la firma de la app ni lo que se fabrica al compilarla
  if (fs.statSync(f).isDirectory()) for (const h of fs.readdirSync(f).sort()) recorre(rel + '/' + h);
  else archivos.push(rel);
};
INCLUYE.forEach(recorre);
// Fuera de la carpeta del proyecto: la automatización de GitHub (va en el zip como github/workflows/…).
const FUERA = [['../.github/workflows/juego.yml', 'github/workflows/juego.yml']];
const enZip = Object.fromEntries(archivos.map(a => [a, a]));
for (const [rel, nombre] of FUERA) if (fs.existsSync(path.join(raiz, rel))) { archivos.push(rel); enZip[rel] = nombre; }

// CRC-32 para el formato zip
const TABLA = Array.from({length: 256}, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLA[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

const partes = [], central = [];
let offset = 0;
const ahora = new Date(), fecha = ((ahora.getFullYear() - 1980) << 9) | ((ahora.getMonth() + 1) << 5) | ahora.getDate(), hora = (ahora.getHours() << 11) | (ahora.getMinutes() << 5);
for (const rel of archivos) {
  const datos = fs.readFileSync(path.join(raiz, rel)), comp = zlib.deflateRawSync(datos, {level: 9});
  const usa = comp.length < datos.length, cuerpo = usa ? comp : datos, nombre = Buffer.from('proyecto/' + enZip[rel], 'utf8'), crc = crc32(datos);
  const cab = Buffer.alloc(30);
  cab.writeUInt32LE(0x04034b50, 0); cab.writeUInt16LE(20, 4); cab.writeUInt16LE(0x0800, 6); cab.writeUInt16LE(usa ? 8 : 0, 8);
  cab.writeUInt16LE(hora, 10); cab.writeUInt16LE(fecha, 12); cab.writeUInt32LE(crc, 14); cab.writeUInt32LE(cuerpo.length, 18);
  cab.writeUInt32LE(datos.length, 22); cab.writeUInt16LE(nombre.length, 26); cab.writeUInt16LE(0, 28);
  partes.push(cab, nombre, cuerpo);
  const c = Buffer.alloc(46);
  c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(usa ? 8 : 0, 10);
  c.writeUInt16LE(hora, 12); c.writeUInt16LE(fecha, 14); c.writeUInt32LE(crc, 16); c.writeUInt32LE(cuerpo.length, 20); c.writeUInt32LE(datos.length, 24);
  c.writeUInt16LE(nombre.length, 28); c.writeUInt32LE(offset, 42);
  central.push(c, nombre);
  offset += cab.length + nombre.length + cuerpo.length;
}
const dir = Buffer.concat(central), fin = Buffer.alloc(22);
fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(archivos.length, 8); fin.writeUInt16LE(archivos.length, 10);
fin.writeUInt32LE(dir.length, 12); fin.writeUInt32LE(offset, 16);
const zip = Buffer.concat([...partes, dir, fin]), salida = path.join(raiz, 'dist', 'Proyecto-para-IA.zip');
fs.writeFileSync(salida, zip);
console.log(`Proyecto-para-IA.zip: ${archivos.length} archivos, ${(zip.length / 1048576).toFixed(1)} MB`);
