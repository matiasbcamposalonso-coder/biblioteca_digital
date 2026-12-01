/* auth.js · Pantallas públicas: iniciar sesión con bloqueo tras 5 intentos (CU01, CU03), recuperar contraseña (CU02) y crear/activar contraseña (CU15). */
'use strict';

// =====================================================================
//  PÁGINAS PÚBLICAS: login, recuperación y restablecimiento de contraseña
// =====================================================================
function shelfSVG(){
  const r = rng(11), cols = ['#1d4ed8','#b91c1c','#15803d','#b45309','#0f766e','#7c3aed','#475569','#c2410c','#be185d','#0369a1','#f1f5f9','#fde68a'];
  let books = '', x = 14;
  for (let row = 0; row < 2; row++){
    x = 14; const base = row === 0 ? 108 : 226;
    while (x < 540){
      const w = 12 + Math.floor(r()*16), h = 62 + Math.floor(r()*38), c = cols[Math.floor(r()*cols.length)];
      if (r() < .08 && x < 500){ books += `<rect x="${x+6}" y="${base-h+4}" width="${w}" height="${h}" rx="2" fill="${c}" opacity=".95" transform="rotate(12 ${x+6+w} ${base})"/>`; x += w + 14; continue; }
      books += `<rect x="${x}" y="${base-h}" width="${w}" height="${h}" rx="2" fill="${c}" opacity=".92"/><rect x="${x+3}" y="${base-h+10}" width="${w-6}" height="2" fill="#fff" opacity=".35"/>`;
      x += w + 2;
      if (r() < .12) x += 18;
    }
    books += `<rect x="0" y="${base}" width="560" height="9" rx="2" fill="#1e3a5f"/><rect x="0" y="${base+9}" width="560" height="4" fill="#0b1b3a" opacity=".6"/>`;
  }
  return `<svg viewBox="0 0 560 240" role="img" aria-label="Estantería con libros">${books}</svg>`;
}
function authLayout(inner){
  return `<div class="auth">
  <section class="auth-visual">
    <div class="auth-brand"><div class="logo">${BRAND_ICON}</div><div>Biblioteca Digital<small>Universidad Tecnológica INACAP</small></div></div>
    <div class="auth-copy">
      <h1>Tu biblioteca, cuando la necesites.</h1>
      <p>Busca en el catálogo, solicita o reserva libros y revisa tus préstamos desde el computador o el teléfono.</p>
      <ul class="auth-feats">
        <li><span>${I('search')}</span>Catálogo en línea con búsqueda avanzada</li>
        <li><span>${I('bell')}</span>Avisos antes de cada vencimiento</li>
        <li><span>${I('shield')}</span>Acceso seguro según tu perfil</li>
      </ul>
    </div>
    <div class="auth-art">${shelfSVG()}</div>
    <p class="auth-foot">© 2026 Biblioteca Digital · Universidad Tecnológica INACAP</p>
  </section>
  <section class="auth-main"><div class="auth-card">${inner}</div>
    <p class="auth-demo">${I('info')} Entorno de demostración · los datos son ficticios</p></section>
  </div>`;
}
const DEMO_CUENTAS = [
  ['Camila Rojas','Estudiante','camila.rojas@demo.inacapmail.cl','Lectura#2026','Préstamo por vencer y reserva en cola'],
  ['Diego Soto','Estudiante','diego.soto@demo.inacapmail.cl','Lectura#2026','Tiene un préstamo atrasado'],
  ['Valentina Muñoz','Estudiante','valentina.munoz@demo.inacapmail.cl','Lectura#2026','Llegó al límite de 3 préstamos'],
  ['Jorge Pérez','Bibliotecario','jorge.perez@demo.inacap.cl','Catalogo#2026','Préstamos y devoluciones'],
  ['Andrea Fuentes','Administrador','andrea.fuentes@demo.inacap.cl','Gestion#2026!','Usuarios, reportes y seguridad']
];
function pgLogin(){
  const m = ui.login.msg; ui.login.msg = null;
  return authLayout(`
    <h2>Iniciar sesión</h2>
    <p class="lead">Ingresa con tu correo institucional. Verás solo las opciones de tu perfil.</p>
    <div class="tags" style="margin:-10px 0 14px"><span class="tag">CU01</span><span class="tag">CU03</span><span class="tag">HU01</span></div>
    ${m ? `<div class="alert alert-${m.k}" role="alert">${I(m.k === 'error' ? 'alert' : m.k === 'ok' ? 'check' : 'info')}<span>${esc(m.t)}</span></div>` : ''}
    <form data-form="login" novalidate>
      <label>Correo institucional<div class="field">${I('mail')}<input name="correo" type="email" autocomplete="username" required value="${esc(ui.login.correo)}" placeholder="nombre.apellido@inacapmail.cl"></div></label>
      <label><span class="row"><span>Contraseña</span><span class="spacer"></span><a href="#/recuperar" style="font-weight:600">¿Olvidaste tu contraseña?</a></span>
        <div class="pw"><div class="field" style="flex:1">${I('lock')}<input name="clave" type="password" autocomplete="current-password" required placeholder="••••••••••"></div><button type="button" class="pw-toggle" data-act="pw-toggle" aria-label="Mostrar u ocultar contraseña">Mostrar</button></div></label>
      <button class="btn btn-primary btn-lg btn-block" type="submit" id="btn-login">Ingresar</button>
    </form>
    <p class="small muted" style="margin-top:12px;display:flex;gap:6px;align-items:center">${I('shield')} Por seguridad, la cuenta se bloquea tras ${CFG.maxIntentos} intentos fallidos.</p>
    <div class="or">Acceso de demostración</div>
    <div class="demo-acc">${DEMO_CUENTAS.map(([n,r,c,k,d]) => `<button type="button" data-act="demo-fill" data-c="${esc(c)}" data-k="${esc(k)}"><span class="avatar">${initials(n)}</span><span class="who"><b>${esc(n)}</b> <span class="pill r-${r.toUpperCase()}">${r}</span><small>${esc(d)}</small></span>${I('chev')}</button>`).join('')}</div>
    <p class="small muted" style="margin-top:10px">Contraseñas de prueba: estudiantes <code>Lectura#2026</code> · bibliotecario <code>Catalogo#2026</code> · administrador <code>Gestion#2026!</code></p>`);
}
async function onLogin(d, f){
  const correo = norm(d.correo), clave = d.clave || '';
  ui.login.correo = d.correo || '';
  if (!correo || !clave){ ui.login.msg = {k:'error', t:'Ingresa tu correo y tu contraseña.'}; return render(); }
  const btn = document.getElementById('btn-login'); btn.disabled = true; btn.textContent = 'Verificando…';
  const u = S.users.find(x => norm(x.correo) === correo);
  // cuenta bloqueada (también para correos no registrados, así no se revela si existen)
  const lockUnknown = S.intentosDesconocidos[correo];
  if (isLocked(u) || (!u && lockUnknown && lockUnknown.hasta > Date.now())){
    const hasta = u ? u.bloqueadoHasta : lockUnknown.hasta;
    log('LOGIN_BLOQUEADO', 'Intento de ingreso con la cuenta bloqueada', d.correo);
    ui.login.msg = {k:'error', t:`Por seguridad, la cuenta está bloqueada temporalmente hasta las ${fT(hasta)}. Puedes esperar o recuperar tu contraseña.`};
    return render();
  }
  const ok = await verificarClave(clave, u);
  if (ok && u.activo && !u.pendiente){ ui.login.correo = ''; return iniciarSesion(u); }
  if (ok && !u.activo){
    log('LOGIN_RECHAZADO', 'Cuenta desactivada', u.correo);
    ui.login.msg = {k:'error', t:'Tu cuenta está desactivada. Acércate a la biblioteca o contacta al administrador.'}; return render();
  }
  // intento fallido
  let n;
  if (u){ u.intentos++; n = u.intentos; }
  else { const x = S.intentosDesconocidos[correo] || {n:0, hasta:0}; x.n++; n = x.n; S.intentosDesconocidos[correo] = x; }
  log('LOGIN_FALLIDO', u ? `Contraseña incorrecta (intento ${n} de ${CFG.maxIntentos})` : 'Correo no registrado (se respondió con mensaje genérico)', d.correo);
  if (n >= CFG.maxIntentos){
    const hasta = Date.now() + CFG.bloqueoMin*60000;
    if (u){
      u.bloqueadoHasta = hasta; u.intentos = 0;
      log('BLOQUEO_CUENTA', `Cuenta bloqueada ${CFG.bloqueoMin} min tras ${CFG.maxIntentos} intentos fallidos`, u.correo);
      mail(u.correo, 'Alerta de seguridad: tu cuenta fue bloqueada', `Hola ${first(u)}:\n\nDetectamos ${CFG.maxIntentos} intentos fallidos de inicio de sesión. Bloqueamos tu cuenta hasta las ${fT(hasta)}.\nSi no fuiste tú, restablece tu contraseña desde «¿Olvidaste tu contraseña?».`);
    } else { S.intentosDesconocidos[correo] = {n:0, hasta}; }
    ui.login.msg = {k:'error', t:`Superaste los ${CFG.maxIntentos} intentos. Por seguridad, la cuenta quedó bloqueada por ${CFG.bloqueoMin} minutos.`};
  } else {
    ui.login.msg = {k:'error', t:`Correo o contraseña incorrectos. Te quedan ${CFG.maxIntentos - n} intento(s) antes del bloqueo temporal.`};
  }
  render();
}

function pgRecuperar(){
  const env = ui.recup.enviado; ui.recup.enviado = false;
  return authLayout(`
    <a class="back" href="#/login">${I('left')} Volver a iniciar sesión</a>
    <h2>Recuperar contraseña</h2>
    <p class="lead">Te enviaremos un enlace a tu correo institucional para crear una nueva contraseña.</p>
    <div class="tags" style="margin:-10px 0 14px"><span class="tag">CU02</span><span class="tag">HU17</span></div>
    ${env ? `<div class="alert alert-ok" role="status">${I('mail')}<span>Si el correo está registrado, enviamos un enlace que vence en ${CFG.tokenHoras} horas y sirve una sola vez. <b>Demo:</b> ábrelo desde «Bandeja de correo», abajo a la derecha.</span></div>` : ''}
    <form data-form="recuperar" novalidate>
      <label>Correo institucional<div class="field">${I('mail')}<input name="correo" type="email" required autocomplete="username" placeholder="nombre.apellido@inacapmail.cl"></div></label>
      <button class="btn btn-primary btn-lg btn-block" type="submit">Enviar enlace</button>
    </form>
    <p class="small muted" style="margin-top:14px;display:flex;gap:6px;align-items:flex-start">${I('shield')} Por seguridad, el mensaje es el mismo exista o no la cuenta.</p>`);
}
function crearToken(u, tipo){
  for (const [k, t] of Object.entries(S.tokens)) if (t.userId === u.id && !t.usado) t.usado = true; // invalida enlaces anteriores
  const tk = randomToken();
  S.tokens[tk] = {userId: u.id, tipo, exp: Date.now() + CFG.tokenHoras*3600e3, usado: false};
  return tk;
}
function onRecuperar(d){
  const u = S.users.find(x => norm(x.correo) === norm(d.correo));
  if (u && u.activo){
    const tk = crearToken(u, 'RECUPERACION');
    mail(u.correo, 'Restablece tu contraseña', `Hola ${first(u)}:\n\nRecibimos una solicitud para restablecer tu contraseña. Usa el siguiente enlace (vence en ${CFG.tokenHoras} horas y sirve una sola vez).\nSi no fuiste tú, ignora este mensaje: tu contraseña actual sigue funcionando.`, '#/restablecer/' + tk, 'Crear nueva contraseña');
    log('RECUPERACION_SOLICITADA', 'Se envió enlace de recuperación', u.correo);
  } else {
    log('RECUPERACION_SOLICITADA', 'Correo no registrado o inactivo (respuesta genérica)', d.correo || '(vacío)');
  }
  ui.recup.enviado = true; render();
}
function pgRestablecer(p){
  const t = S.tokens[p[1]], u = t && userById(t.userId);
  if (!t || t.usado || t.exp < Date.now() || !u){
    return authLayout(`<h2>Enlace no válido</h2><p class="lead">El enlace venció, ya fue utilizado o no existe.</p>
      <div class="alert alert-error">${I('alert')}<span>Por seguridad, cada enlace sirve una sola vez y por ${CFG.tokenHoras} horas.</span></div>
      <div class="row"><a class="btn btn-primary" href="#/recuperar">Solicitar nuevo enlace</a><a class="btn" href="#/login">Ir al inicio de sesión</a></div>`);
  }
  const act = t.tipo === 'ACTIVACION';
  const masked = u.correo.replace(/^(.{2}).*(@.*)$/, '$1•••••$2');
  return authLayout(`
    <h2>${act ? 'Activa tu cuenta' : 'Crea una nueva contraseña'}</h2>
    <p class="lead">Cuenta <b>${esc(masked)}</b>. Elige una contraseña que no uses en otros sitios.</p>
    <div class="tags" style="margin:-10px 0 14px"><span class="tag">CU15</span></div>
    <form data-form="restablecer" data-token="${esc(p[1])}" data-user="${esc(u.id)}" novalidate>
      <label>Nueva contraseña<div class="pw"><div class="field" style="flex:1">${I('key')}<input name="clave" type="password" data-pol autocomplete="new-password" required></div><button type="button" class="pw-toggle" data-act="pw-toggle">Mostrar</button></div></label>
      <div class="pwbox">
        <div class="row small" style="margin-bottom:6px"><span>Seguridad de la contraseña</span><span class="spacer"></span><b id="pw-label" class="muted">—</b></div>
        <div class="meter"><span id="pw-meter"></span></div>
        <ul class="checklist" id="pw-list" style="margin:10px 0 0">${politica('', u).map(x => ckItem({t:x.t})).join('')}</ul>
      </div>
      <label>Repite la contraseña<div class="field">${I('key')}<input name="clave2" type="password" data-pol autocomplete="new-password" required></div></label>
      <p class="small" id="pw-match" style="margin:-6px 0 12px"></p>
      <button class="btn btn-primary btn-lg btn-block" type="submit">${act ? 'Activar mi cuenta' : 'Guardar contraseña'}</button>
    </form>`);
}
function livePolicy(f){
  const u = userById(f.dataset.user); const pw = f.clave.value, pw2 = f.clave2.value;
  const r = politica(pw, u), z = fuerza(pw, u);
  document.getElementById('pw-list').innerHTML = r.map(x => ckItem(pw ? x : {t:x.t})).join('');
  const m = document.getElementById('pw-meter'); m.style.width = (pw ? z.pct : 0) + '%'; m.style.background = z.color;
  const l = document.getElementById('pw-label'); l.textContent = pw ? z.label : '—'; l.style.color = pw ? z.color : '';
  const pm = document.getElementById('pw-match');
  pm.textContent = pw2 ? (pw === pw2 ? '✓ Las contraseñas coinciden.' : 'Las contraseñas no coinciden.') : '';
  pm.style.color = pw === pw2 ? 'var(--ok)' : 'var(--bad)';
}
async function onRestablecer(d, f){
  const t = S.tokens[f.dataset.token], u = t && userById(t.userId);
  if (!t || t.usado || t.exp < Date.now()) return render();
  const fallos = politica(d.clave || '', u).filter(x => !x.ok);
  if (fallos.length){ toast('La contraseña no cumple: ' + fallos.map(x => x.t.toLowerCase()).join('; ') + '.', 'bad'); return; }
  if (d.clave !== d.clave2){ toast('Las contraseñas no coinciden.', 'bad'); return; }
  const h = await pbkdf2(d.clave); u.salt = h.salt; u.hash = h.hash;
  u.intentos = 0; u.bloqueadoHasta = null; u.pendiente = false; t.usado = true;
  log(t.tipo === 'ACTIVACION' ? 'CUENTA_ACTIVADA' : 'CONTRASENA_ACTUALIZADA', 'Contraseña definida por el propio usuario mediante enlace de un solo uso', u.correo);
  mail(u.correo, 'Tu contraseña fue actualizada', `Hola ${first(u)}:\n\nTu contraseña se cambió el ${fDT(new Date())}. Si no fuiste tú, contacta de inmediato a la biblioteca.`);
  ui.login.msg = {k:'ok', t:'Contraseña guardada. Ya puedes iniciar sesión.'}; ui.login.correo = u.correo;
  go('#/login');
}
