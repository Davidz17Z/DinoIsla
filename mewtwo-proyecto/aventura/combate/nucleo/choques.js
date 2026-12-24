// Qué pasa cuando dos ataques se tocan (AttackInteractionSystem). No hay casos escritos a mano: cada ataque llega como un cuerpo con energía («fuerza»),
// masa, velocidad y las propiedades de su elemento (datos/elementos.json), y el resultado sale de compararlas.
(()=>{
 const {lim,V}=COMBATE;
 const pos=x=>x>0?x:0,frio=e=>pos(-e.calor),calor=e=>pos(e.calor);
 // Cuánto vale cada punto de energía de A contra B
 function empuja(a,b){
  return Math.max(.15,1
   +.6*a.agua*calor(b)*(1-.7*frio(a))-.35*calor(a)*b.agua          // el agua apaga; al fuego le cuesta contra el agua
   +.8*calor(a)*frio(b)*(.4+b.solido)               // lo caliente derrite lo helado
   +.4*frio(a)*b.agua*(1-frio(b))                    // lo helado cuaja el agua
   +.5*calor(a)*b.arde-.2*a.arde*calor(b)            // lo que arde, arde
   +.3*a.solido*(1-b.solido)*(1-b.etereo)            // la materia pesa más que la energía suelta
   +.25*a.electrico*b.agua-.35*a.electrico*b.solido*(1-b.agua))   // la electricidad corre por el agua y se pierde en la piedra
 }
 // Cuánto se tocan de verdad: lo etéreo pasa casi de largo por lo material
 const acople=(a,b)=>1-.95*Math.abs(a.etereo-b.etereo)*Math.max(a.solido,b.solido,.35);
 // A y B: {fuerza, fuerza0, masa, v:{x,y,z}, e: elemento, absorbe, dura}. «dura»: no se gasta entera (un chorro que sigue saliendo). Devuelve lo que queda de cada uno y por qué
 function choque(A,B){
  const a=A.e,b=B.e,va=V.norm(A.v),vb=V.norm(B.v),frente=-V.punto(va,vb),c=acople(a,b)*(frente<-.2?.5:1),ka=empuja(a,b),kb=empuja(b,a),ea=A.fuerza*ka*c,eb=B.fuerza*kb*c,suma=ea+eb+1e-6;
  // Parte que cada uno cuela a través del otro: la electricidad por el agua
  const cuelaA=.75*a.electrico*b.agua,cuelaB=.75*b.electrico*a.agua;
  // Desviar: viento, mente y gravedad mueven lo ligero sin tener que destruirlo. Cuenta el impulso (masa · velocidad), no la potencia
  const manda=(x,e,y,Y)=>{const m=(.95*e.viento*(1-.5*Y.e.gravedad)+.8*e.mente*(1-Y.e.etereo*.4)+.8*e.gravedad)*(1-.8*Y.dura);return m<=0?0:lim(m*x/(x+.35*y+Y.masa*V.largo(Y.v)*.055))};
  const dA=B.absorbe?0:manda(ea,a,eb,B),dB=A.absorbe?0:manda(eb,b,ea,A);
  const quitaB=Math.min(B.fuerza,ea/kb*(1-cuelaB)*(1-dA)),quitaA=Math.min(A.fuerza,eb/ka*(1-cuelaA)*(1-dB));
  const s={a:{fuerza:A.fuerza-quitaA,desvia:dB>.28?dB:0},b:{fuerza:B.fuerza-quitaB,desvia:dA>.28?dA:0},energia:0,explota:0,ambiente:[],domina:ea/suma,frente};
  s.a.capturado=b.mente>.5&&dB>.62&&s.a.fuerza>0;s.b.capturado=a.mente>.5&&dA>.62&&s.b.fuerza>0;
  // Romperse en trozos: lo sólido que ha perdido más de la mitad
  const f0A=A.fuerza0||A.fuerza,f0B=B.fuerza0||B.fuerza;
  s.a.rompe=a.solido>.5&&!A.dura&&s.a.fuerza<f0A*.55&&quitaA>f0A*.2;s.b.rompe=b.solido>.5&&!B.dura&&s.b.fuerza<f0B*.55&&quitaB>f0B*.2;
  const minimo=x=>x.dura?0:Math.max(.6,(x.fuerza0||x.fuerza)*.12);s.a.muere=!A.dura&&s.a.fuerza<=minimo(A);s.b.muere=!B.dura&&s.b.fuerza<=minimo(B);
  s.energia=Math.min(quitaA*ka,quitaB*kb);
  // Explosión: las dos energías se gastan a la vez y alguna es inestable
  if(!A.absorbe&&!B.absorbe){const x=s.energia*(a.inestable+b.inestable)*.5*(1-Math.max(dA,dB));if(x>2.4)s.explota=x}
  // Lo que deja en el sitio
  const vapor=Math.min(quitaA,quitaB)*(calor(a)*Math.max(b.agua,frio(b))+calor(b)*Math.max(a.agua,frio(a)));if(vapor>.8)s.ambiente.push({que:'vapor',cuanto:vapor});
  const hielo=Math.min(quitaA,quitaB)*(frio(a)*b.agua*(1-frio(b))+frio(b)*a.agua*(1-frio(a)));if(hielo>.8)s.ambiente.push({que:'hielo',cuanto:hielo});
  const chispa=(a.electrico*b.agua+b.electrico*a.agua)*s.energia;if(chispa>.8)s.ambiente.push({que:'descarga',cuanto:chispa});
  const polvo=a.solido*b.solido*(quitaA+quitaB)*(1-a.agua)*(1-b.agua);if(polvo>1.5)s.ambiente.push({que:'polvo',cuanto:polvo});
  s.resultado=A.absorbe||B.absorbe?(s.a.muere&&A.absorbe||s.b.muere&&B.absorbe?'supera':'absorbe'):s.a.capturado||s.b.capturado?'captura':s.a.desvia||s.b.desvia?'desvia':s.explota&&s.a.muere&&s.b.muere?'explosion':s.a.muere&&s.b.muere?'neutraliza':s.a.rompe||s.b.rompe?'fragmenta':cuelaA>.5||cuelaB>.5?'conduce':s.a.muere||s.b.muere?'supera':'continua';
  return s
 }
 Object.assign(COMBATE,{choque,afinidad:(a,b)=>empuja(a,b)*acople(a,b)})
})();
