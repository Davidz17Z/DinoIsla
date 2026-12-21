const skills=[
 ['J','Golpe','jab',0,.03,'M7 23 3 15 4 10 8 9 10 4 14 3 17 6 21 4 24 6 26 13 23 21 14 27Z M8 9l3 5 5-1-2-9M17 6l2 6M10 21l3-6 6-2 5 3M2 24l4-2M18 29l4-5'],
 ['K','Patada','kick',0,1.13,'M4 25l8-8 4-8 9-5 3 4-8 7-4 10-4 2Z M4 18Q2 7 14 4M7 17q-1-5 4-8M19 26q7-3 9-11'],
 ['L','Coletazo','tail',0,1.73,'M3 10Q7 2 19 5Q29 8 27 17Q25 27 11 27L4 23Q20 25 22 15Q23 6 12 9Q7 14 3 10ZM5 19q11 4 13-5M12 14l2-2'],
 ['Q','Bola Sombra','orb',18,1.19,'M7 15a8 8 0 1 0 16 0 8 8 0 1 0-16 0M3 21Q-1 8 12 3M27 9Q31 22 18 27M4 18Q12 23 26 11M12 7Q11 19 22 22M6 25l2 2M22 3l2 2'],
 ['E','Psicorrayo','ray',12,.15,'M3 27 19 7 23 8 24 12ZM10 22l15-7M6 17l9-12M22 2l1 3M25 6l4-2M27 10h2M3 23l4-5'],
 ['R','Onda psi','wave',35,3.56,'M15 7l2 6 5 2-5 2-2 6-2-6-5-2 5-2ZM9 7Q0 15 9 23M21 7Q30 15 21 23M6 4Q-5 15 6 26M24 4Q35 15 24 26']
],keys={},cd=skills.map(()=>0),buttons=[];
// Nombre, coste y recarga de cada habilidad salen de la ficha del personaje (datos/pokemon/*.json).
function datosSkills(){for(const s of skills){const a=ATQ(s[2]);s[1]=a.nombre??s[1];s[3]=a.coste??s[3];s[4]=a.recarga??s[4]}}
datosSkills();
