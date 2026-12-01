/* datos.js · Datos de prueba (usuarios, materiales, ejemplares, préstamos y reservas), expiración de solicitudes y cola de reservas. */
'use strict';

// ---------- Datos de prueba ----------
function rng(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
async function seed(){
  const now = new Date(), hoy = day0(now);
  const U = (id, nombre, correo, rol, extra, clave) => ({id, nombre, correo, rol, activo:true, pendiente:false, intentos:0, bloqueadoHasta:null, ultimoAcceso:null, creado: addD(hoy,-200), clave, ...extra});
  const seedUsers = [
    U('U1','Camila Rojas','camila.rojas@demo.inacapmail.cl','ESTUDIANTE',{matricula:'2024-1187', carrera:'Ingeniería en Informática'},'Lectura#2026'),
    U('U2','Diego Soto','diego.soto@demo.inacapmail.cl','ESTUDIANTE',{matricula:'2023-0942', carrera:'Analista Programador'},'Lectura#2026'),
    U('U3','Valentina Muñoz','valentina.munoz@demo.inacapmail.cl','ESTUDIANTE',{matricula:'2025-0311', carrera:'Ingeniería en Ciberseguridad'},'Lectura#2026'),
    U('U4','Martina Lagos','martina.lagos@demo.inacapmail.cl','ESTUDIANTE',{matricula:'2024-0450', carrera:'Diseño Gráfico'},'Lectura#2026'),
    U('U5','Jorge Pérez','jorge.perez@demo.inacap.cl','BIBLIOTECARIO',{sede:'Santiago Centro', turno:'Mañana'},'Catalogo#2026'),
    U('U6','Andrea Fuentes','andrea.fuentes@demo.inacap.cl','ADMINISTRADOR',{cargo:'Jefa de Biblioteca'},'Gestion#2026!')
  ];
  for (const u of seedUsers){ const h = await pbkdf2(u.clave); u.salt = h.salt; u.hash = h.hash; delete u.clave; }
  S.users = seedUsers;

  const M = (id,titulo,autor,isbn,categoria,anio,formato,n,desc) => ({id,titulo,autor,isbn,categoria,anio,formato,n,desc});
  const mats = [
    M('M01','Ingeniería de software','Ian Sommerville','978-607-32-0603-7','Ingeniería de software',2011,'Impreso',3,'Texto de referencia sobre el proceso de desarrollo: requisitos, modelado, diseño, pruebas y evolución del software.'),
    M('M02','UML gota a gota','Martin Fowler','978-968-444-364-8','Ingeniería de software',1999,'Impreso',2,'Guía breve de la notación UML con ejemplos prácticos de diagramas de clases, casos de uso, secuencia y actividades.'),
    M('M03','User Stories Applied','Mike Cohn','978-0-321-20568-1','Metodologías ágiles',2004,'Impreso',2,'Cómo escribir, estimar y priorizar historias de usuario en proyectos que trabajan con metodologías ágiles.'),
    M('M04','Código limpio','Robert C. Martin','978-84-415-3210-6','Programación',2012,'Impreso',1,'Prácticas para escribir código legible y fácil de mantener: nombres, funciones, comentarios, pruebas y refactorización.'),
    M('M05','Fundamentos de bases de datos','Silberschatz, Korth y Sudarshan','978-84-481-9033-0','Bases de datos',2014,'Impreso',3,'Modelo relacional, SQL, diseño de bases de datos, transacciones y almacenamiento, con ejercicios por capítulo.'),
    M('M06','Redes de computadoras','Andrew S. Tanenbaum','978-607-32-0817-8','Redes',2012,'Impreso',2,'Arquitectura de redes por capas, desde el nivel físico hasta las aplicaciones de Internet y la seguridad.'),
    M('M07','Cálculo de una variable','James Stewart','978-607-522-842-6','Matemáticas',2018,'Impreso',4,'Límites, derivadas, integrales y sus aplicaciones, con ejemplos resueltos y problemas de práctica.'),
    M('M08','Física para ciencias e ingeniería','Serway y Jewett','978-607-526-304-9','Física',2018,'Impreso',2,'Mecánica, ondas, termodinámica y electromagnetismo orientados a estudiantes de ingeniería.'),
    M('M09','Scrum: el arte de hacer el doble de trabajo en la mitad de tiempo','Jeff Sutherland','978-607-747-284-1','Metodologías ágiles',2015,'Digital (licencia)',2,'El origen de Scrum contado por uno de sus creadores y cómo aplicarlo para entregar valor en ciclos cortos.'),
    M('M10','Fundamentos de seguridad en redes','William Stallings','978-84-205-4002-1','Seguridad informática',2004,'Impreso',2,'Criptografía, autenticación, seguridad en la web y protección de redes, explicadas con casos aplicados.'),
    M('M11','Curso intensivo de Python','Eric Matthes','978-84-415-4718-6','Programación',2023,'Impreso',2,'Introducción práctica a la programación en Python, con proyectos guiados para consolidar lo aprendido.'),
    M('M12','Inteligencia artificial: un enfoque moderno','Russell y Norvig','978-84-205-4003-8','Inteligencia artificial',2004,'Impreso',1,'Agentes inteligentes, búsqueda, razonamiento, aprendizaje automático y sus aplicaciones.')
  ];
  let inv = 0;
  S.materials = mats.map(({n, ...m}) => m);
  for (const m of mats) for (let i = 0; i < m.n; i++){
    inv++; S.copies.push({codigo: 'INV-' + String(inv).padStart(4,'0'), materialId: m.id, estado: 'DISPONIBLE', ubicacion: `Estante ${String.fromCharCode(65 + (inv % 6))}-${1 + (inv % 9)}`});
  }
  const firstCopy = mid => S.copies.find(c => c.materialId === mid && c.estado === 'DISPONIBLE');
  const prestar = (userId, mid, haceDias) => {
    const c = firstCopy(mid); c.estado = 'PRESTADO';
    const fp = addD(hoy, -haceDias); fp.setHours(10, 15);
    S.loans.push({id: uid('P'), codigo: c.codigo, userId, bibId: 'U5', fechaPrestamo: fp, fechaVencimiento: addD(day0(fp), CFG.diasPrestamo), fechaDevolucion: null, estado: 'VIGENTE'});
  };
  // Historial de préstamos devueltos (alimenta los reportes)
  const r = rng(2026); const est = ['U1','U2','U3','U4'];
  for (let i = 0; i < 64; i++){
    const m = S.materials[Math.floor(r() * S.materials.length * 0.999)];
    const cs = S.copies.filter(c => c.materialId === m.id);
    const c = cs[Math.floor(r() * cs.length)];
    const fp = addD(hoy, -(3 + Math.floor(r() * 40))); fp.setHours(9 + Math.floor(r()*9), Math.floor(r()*60));
    const fdv = addD(fp, 1 + Math.floor(r() * 8));
    S.loans.push({id: uid('P'), codigo: c.codigo, userId: est[Math.floor(r()*4)], bibId: 'U5', fechaPrestamo: fp, fechaVencimiento: addD(day0(fp), CFG.diasPrestamo), fechaDevolucion: fdv, estado: 'DEVUELTO'});
  }
  // Préstamos vigentes que dejan listos los casos de la demostración
  prestar('U1','M01',5);                       // Camila: vence en 2 días (alerta)
  prestar('U3','M04',3); prestar('U3','M05',2); prestar('U3','M07',1); // Valentina: 3 préstamos (límite)
  prestar('U2','M12',10);                      // Diego: atrasado 3 días
  // Reservas
  S.reservas.push({id: uid('R'), materialId:'M04', userId:'U1', fechaSolicitud: addD(now,-2), estado:'ACTIVA', codigo:null, limite:null});   // Camila en cola por Código limpio
  S.reservas.push({id: uid('R'), materialId:'M12', userId:'U4', fechaSolicitud: addD(now,-1), estado:'ACTIVA', codigo:null, limite:null});   // Martina en cola por IA
  const c6 = firstCopy('M06'); c6.estado = 'RESERVADO';
  S.reservas.push({id: uid('R'), materialId:'M06', userId:'U4', fechaSolicitud: addD(now,-1), estado:'DISPONIBLE', codigo: c6.codigo, limite: new Date(Date.now() + 26*3600e3)}); // Martina: solicitud lista para retirar
  const cRep = S.copies.find(c => c.materialId === 'M07' && c.estado === 'DISPONIBLE'); cRep.estado = 'EN_REPARACION';
  // Auditoría inicial
  const ev = (h, usuario, tipo, detalle) => S.audit.push({id: uid('E'), fecha: new Date(Date.now() - h*3600e3), usuario, tipo, detalle, ip: fakeIp()});
  ev(2,'jorge.perez@demo.inacap.cl','LOGIN_OK','Inicio de sesión correcto (Bibliotecario)');
  ev(5,'diego.soto@demo.inacapmail.cl','LOGIN_FALLIDO','Contraseña incorrecta (intento 1 de 5)');
  ev(26,'andrea.fuentes@demo.inacap.cl','CAMBIO_PERFIL','martina.lagos@demo.inacapmail.cl: Bibliotecario → Estudiante. Motivo: perfil asignado por error');
  ev(30,'desconocido@correo.cl','LOGIN_FALLIDO','Correo no registrado (se respondió con mensaje genérico)');
  S.audit.sort((a,b) => b.fecha - a.fecha);
  mail('martina.lagos@demo.inacapmail.cl','Tu solicitud está lista para retirar',`Hola Martina:\n\nEl ejemplar ${c6.codigo} de «Redes de computadoras» está apartado a tu nombre.\nRetíralo en el mesón de la biblioteca antes del ${fDT(S.reservas[2].limite)}.`);
  S.mails.forEach(m => m.leido = true); updFab();
}

// Tareas automáticas: expiración de solicitudes no retiradas (S2)
function mantenimiento(){
  const now = Date.now();
  for (const r of S.reservas.filter(r => r.estado === 'DISPONIBLE' && r.limite && r.limite.getTime() < now)){
    r.estado = 'EXPIRADA';
    const c = copy(r.codigo); log('RESERVA_EXPIRADA', `Reserva ${r.id} no retirada en ${CFG.horasRetiro} h`, 'sistema');
    if (c) asignarSiguiente(c);
  }
}
function asignarSiguiente(c){
  const next = colaOf(c.materialId)[0];
  if (next){
    const u = userById(next.userId), m = mat(c.materialId);
    next.estado = 'DISPONIBLE'; next.codigo = c.codigo; next.limite = new Date(Date.now() + CFG.horasRetiro*3600e3);
    c.estado = 'RESERVADO';
    mail(u.correo, 'Tu reserva está disponible', `Hola ${first(u)}:\n\n«${m.titulo}» ya está disponible para ti (ejemplar ${c.codigo}).\nRetíralo en el mesón antes del ${fDT(next.limite)}. Si no lo retiras, la reserva pasa a la siguiente persona.`);
    log('NOTIFICACION_ENVIADA', `Aviso de reserva disponible a ${u.correo} («${m.titulo}»)`, 'sistema');
    return next;
  }
  c.estado = 'DISPONIBLE';
  return null;
}
