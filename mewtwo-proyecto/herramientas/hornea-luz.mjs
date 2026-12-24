// Calcula la luz del bosque una vez y para siempre: qué parte del suelo está al sol y cuánto cielo ve cada punto, con las hojas de verdad de cada árbol.
// El juego solo lee el dibujo. Hay que repetirlo si cambian los árboles o el terreno (si no, el juego lo nota por la firma y hace la luz como antes).
// Uso: node herramientas/hornea-luz.mjs pc|movil carpeta lado soles cielos   (con 0 soles o 0 cielos se salta esa mitad, para repartirlo en dos)   → carpeta/luz-sol-*.gris y luz-cielo-*.gris (un byte por punto) y la firma para aventura/horno.js; modelado/bosque/luz.py los pasa a webp. Necesita playwright.
import {createRequire} from 'node:module';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const {chromium} = createRequire('/opt/')('playwright'), raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cual = process.argv[2] || 'pc', sale = process.argv[3] || '.', LADO = +(process.argv[4] || 2048), SOLES = +(process.argv[5] || 40), CIELOS = +(process.argv[6] || 90);
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const p = await b.newPage({viewport: {width: 320, height: 200}, ...(cual === 'movil' ? {isMobile: true, hasTouch: true} : {})});
p.on('pageerror', e => console.log('ERROR', e.message));
await p.addInitScript(() => { window.requestAnimationFrame = () => 0; localStorage.setItem('mewtwoGraficos', JSON.stringify({preset: 'media'})); });
await p.goto('file://' + path.join(raiz, 'dist/Aventura-' + (cual === 'movil' ? 'Movil' : 'PC') + '.html'));
await p.waitForFunction(() => window.juegoPuesto, null, {timeout: 120000, polling: 100});
await p.evaluate(({LADO}) => {
  const G = terreno.LADO, escena = new T.Scene(), gl = renderer.getContext();
  const vs = `varying vec2 vU;varying float vD;uniform vec3 hacia;void main(){vec4 q=vec4(position,1.);
   #ifdef USE_INSTANCING
   q=instanceMatrix*q;
   #endif
   vU=uv;vD=dot(q.xyz,hacia);gl_Position=projectionMatrix*viewMatrix*q;}`;
  const H = {value: new T.Vector3()}, hoja = vegetacion.follaje.map, mat = m => new T.ShaderMaterial({side: T.DoubleSide, uniforms: {hacia: H, hojas: {value: hoja}}, vertexShader: vs,
    fragmentShader: `varying vec2 vU;varying float vD;uniform sampler2D hojas;void main(){${m ? 'if(vU.x<1.5&&texture2D(hojas,vU).a<.45)discard;' : ''}gl_FragColor=vec4(vD,0.,0.,1.);}`});
  const mh = mat(true), mr = mat(false);let tri = 0;
  for (const k of vegetacion.capas) {   // helechos y matas bajas no: se mueven y ya tienen su propia luz
    if (!k.sombra || !k.n) continue;const g = k.cerca.clone(), f = k.mat === vegetacion.follaje;if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const o = new T.InstancedMesh(g, f ? mh : mr, k.n);o.instanceMatrix.array.set(k.mat4.subarray(0, k.n * 16));o.frustumCulled = false;escena.add(o);tri += (g.index ? g.index.count : g.attributes.position.count) / 3 * k.n
  }
  for (const t of terreno.trozos) { const g = t.malla.geometry.clone();g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));const o = new T.Mesh(g, mr);o.frustumCulled = false;escena.add(o) }
  const Q = 4096, hondo = new T.WebGLRenderTarget(Q, Q, {type: T.FloatType, format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter});
  const suma = [0, 1].map(() => new T.WebGLRenderTarget(LADO, LADO, {type: T.FloatType, format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false}));
  const ojo = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), plano = new T.Scene(), UV = {hondo: {value: hondo.texture}, alturas: {value: terreno.alturas}, vista: {value: new T.Matrix4()}, hacia: H, peso: {value: 1}, margen: {value: .12}, corre: {value: new T.Vector2()}};
  plano.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, depthTest: false, depthWrite: false, uniforms: UV, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 vU;uniform sampler2D hondo,alturas;uniform mat4 vista;uniform vec3 hacia;uniform float peso,margen;uniform vec2 corre;const float V=${(terreno.N + 1).toFixed(1)};
    void main(){vec2 u=vU+corre/${LADO.toFixed(1)};vec2 xz=(u-.5)*${G.toFixed(1)};vec2 g=clamp(u*(V-1.),0.,V-1.01),fr=fract(g);ivec2 i0=ivec2(floor(g));
     // la altura, triángulo a triángulo, igual que la malla del terreno; bajo el agua se mira desde la superficie del fondo
     float a=texelFetch(alturas,i0,0).r,b=texelFetch(alturas,i0+ivec2(1,0),0).r,c0=texelFetch(alturas,i0+ivec2(0,1),0).r,d0=texelFetch(alturas,i0+ivec2(1,1),0).r;
     float y=fr.x+fr.y<=1.?a+fr.x*(b-a)+fr.y*(c0-a):d0+(1.-fr.x)*(c0-d0)+(1.-fr.y)*(b-d0);vec3 nor=normalize(vec3(a-b,${terreno.PASO.toFixed(3)},a-c0));
     vec3 p=vec3(xz.x,y+.03,xz.y)+nor*.12;vec4 c=vista*vec4(p,1.);vec2 q=c.xy*.5+.5;
     float d=texture2D(hondo,q).r;gl_FragColor=vec4(d>dot(p,hacia)+margen?0.:peso,0.,0.,1.);}`})));
  const cam2 = new T.OrthographicCamera(-1, 1, 1, -1, -400, 400);
  window.pasa = (cual, x, y, z, peso, margen, cx, cy) => {
    const d = H.value.set(x, y, z).normalize();cam2.position.set(0, 8, 0);cam2.up.set(0, Math.abs(d.y) > .98 ? 0 : 1, Math.abs(d.y) > .98 ? 1 : 0);cam2.lookAt(-d.x, 8 - d.y, -d.z);cam2.updateMatrixWorld(true);
    const r = G * .5 * 1.42, e = G * .5 * (Math.abs(d.y) * 1.42) + 34 * Math.sqrt(1 - d.y * d.y);Object.assign(cam2, {left: -r, right: r, top: e, bottom: -e});cam2.updateProjectionMatrix();
    renderer.autoClear = true;const a = renderer.getClearAlpha();renderer.setClearColor(0, 0);renderer.setRenderTarget(hondo);gl.clearColor(-1e4, 0, 0, 1);gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);renderer.autoClear = false;renderer.render(escena, cam2);
    UV.vista.value.multiplyMatrices(cam2.projectionMatrix, cam2.matrixWorldInverse);UV.peso.value = peso;UV.margen.value = margen;UV.corre.value.set(cx, cy);renderer.setRenderTarget(suma[cual]);renderer.render(plano, ojo);renderer.setRenderTarget(null);gl.finish()
  };
  for (const s of suma) { renderer.setRenderTarget(s);gl.clearColor(0, 0, 0, 1);gl.clear(gl.COLOR_BUFFER_BIT) }renderer.setRenderTarget(null);scene.background = null;
  window.lee = c => { const d = new Float32Array(LADO * LADO * 4);renderer.setRenderTarget(suma[c]);gl.readPixels(0, 0, LADO, LADO, gl.RGBA, gl.FLOAT, d);renderer.setRenderTarget(null);const o = new Uint8Array(LADO * LADO);for (let i = 0; i < o.length; i++) o[i] = Math.max(0, Math.min(255, Math.round(d[i * 4] * 255)));let s = '';for (let i = 0; i < o.length; i += 32768) s += String.fromCharCode(...o.subarray(i, i + 32768));return btoa(s) };
  console.log('triángulos', tri);window.tri = tri
}, {LADO});
const t0 = Date.now(), s = await p.evaluate(() => vegetacionSol.value.toArray());console.log(cual, 'triángulos', await p.evaluate(() => Math.round(tri)), 'sol', s.map(x => x.toFixed(2)).join(' '));
const oro = 2.399963, hal = (i, b) => { let f = 1, r = 0;while (i) { f /= b;r += f * (i % b);i = Math.floor(i / b) }return r };
for (let i = 0; i < SOLES; i++) { const r = .016 * Math.sqrt((i + .5) / SOLES), a = i * oro, u = [s[2], 0, -s[0]], l = Math.hypot(...u), e = u.map(x => x / l), w = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]];await p.evaluate(v => pasa(0, ...v), [...s.map((x, k) => x + r * (Math.cos(a) * e[k] + Math.sin(a) * w[k])), 1 / SOLES, .14, hal(i + 1, 2) - .5, hal(i + 1, 3) - .5]);if (i === 1) console.log('una pasada', (Date.now() - t0) / 2, 'ms') }
for (let i = 0; i < CIELOS; i++) { const c = Math.sqrt(1 - (i + .5) / CIELOS), r = Math.sqrt(1 - c * c), a = i * oro;await p.evaluate(v => pasa(1, ...v), [r * Math.cos(a), Math.max(.12, c), r * Math.sin(a), 1 / CIELOS, .2, hal(i + 1, 2) - .5, hal(i + 1, 3) - .5]) }
for (const [i, n] of ['sol', 'cielo'].entries()) if (i ? CIELOS : SOLES) fs.writeFileSync(path.join(sale, `luz-${n}-${cual}.gris`), Buffer.from(await p.evaluate(i => lee(i), i), 'base64'));
console.log('firma', await p.evaluate(() => typeof firmaDelBosque === 'function' ? firmaDelBosque() : '¿?'), Math.round((Date.now() - t0) / 1000), 's');await b.close();
