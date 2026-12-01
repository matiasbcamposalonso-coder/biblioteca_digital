/* router.js · Enrutador con control de acceso por perfil (Acceso denegado + auditoría), menú lateral, notificaciones y estructura de la página. */
'use strict';

// ---------- Enrutador con control de acceso por perfil ----------
// La ruta se guarda en memoria para que la navegación funcione aunque el archivo
// se abra en un visor que no permite cambiar la URL.
let ROUTE = location.hash.startsWith('#/') ? location.hash : '#/login';
function go(h){
  ROUTE = h;
  try { if (location.hash !== h) history.pushState(null, '', h); } catch (e) { /* visor sin historial */ }
  render();
}
const syncRoute = () => { if (location.hash.startsWith('#/') && location.hash !== ROUTE){ ROUTE = location.hash; render(); } };
window.addEventListener('hashchange', syncRoute);
window.addEventListener('popstate', syncRoute);
let lastDenied = '';
function render(){
  mantenimiento();
  guardar(); // cada cambio queda guardado en el navegador
  const p = (ROUTE.replace(/^#\/?/, '') || 'login').split('/');
  const u = cur();
  const pub = {login: pgLogin, recuperar: pgRecuperar, restablecer: pgRestablecer};
  window.scrollTo(0, 0);
  if (pub[p[0]]){
    if (p[0] === 'login' && u) return go('#/' + ROLES[u.rol].base + '/inicio');
    document.body.dataset.rol = '';
    app.innerHTML = pub[p[0]](p);
    return;
  }
  if (!u){ ui.login.msg = {k:'info', t:'Debes iniciar sesión para continuar.'}; return go('#/login'); }
  document.body.dataset.rol = u.rol;
  const base = ROLES[u.rol].base;
  let content;
  if (PAGES[p[0]] && p[0] !== base){
    const key = u.id + ROUTE;
    if (lastDenied !== key){ log('ACCESO_DENEGADO', `Perfil ${ROLES[u.rol].nombre} intentó abrir ${ROUTE}`); lastDenied = key; }
    content = pg403();
  } else if (!PAGES[p[0]]) {
    content = pgNoExiste();
  } else {
    const fn = PAGES[base][p[1] || 'inicio'];
    content = fn ? fn(p) : pgNoExiste();
  }
  const fl = ui.flash; ui.flash = null;
  app.innerHTML = shell(u, p, (fl ? `<div class="alert alert-${fl.k}" role="status">${I('info')}<span>${esc(fl.t)}</span></div>` : '') + content);
}

const NAV = {
  ESTUDIANTE: [['inicio','Inicio','home',''],['catalogo','Catálogo','search','CU04–06'],['mis-prestamos','Mis préstamos','book','CU07–08']],
  BIBLIOTECARIO: [['inicio','Panel del mesón','home',''],['prestamo','Registrar préstamo','out','CU09–10'],['devolucion','Registrar devolución','ret','CU11–12'],['material','Colección','library','CU13']],
  ADMINISTRADOR: [['inicio','Panel general','home',''],['usuarios','Usuarios y perfiles','users','CU14–15'],['reportes','Reportes','chart','CU16'],['seguridad','Seguridad y auditoría','shield','CU17']]
};
const TITLES = {catalogo:'Catálogo', material:'Catálogo', 'mis-prestamos':'Mis préstamos', prestamo:'Registrar préstamo', devolucion:'Registrar devolución', usuarios:'Usuarios y perfiles', reportes:'Reportes', seguridad:'Seguridad y auditoría'};
const BRAND_ICON = I('book');

function notifs(u){
  const out = [];
  if (u.rol === 'ESTUDIANTE'){
    loansOf(u.id).forEach(l => { const d = diffD(new Date(), l.fechaVencimiento);
      if (d < 0) out.push({tone:'bad', icon:'alert', t:`«${matOfLoan(l).titulo}» está atrasado ${-d} día(s).`, href:'#/est/mis-prestamos'});
      else if (d <= 2) out.push({tone:'warn', icon:'clock', t:`«${matOfLoan(l).titulo}» vence ${d === 0 ? 'hoy' : 'el ' + fL(l.fechaVencimiento)}.`, href:'#/est/mis-prestamos'}); });
    S.reservas.filter(r => r.userId === u.id && r.estado === 'DISPONIBLE').forEach(r => out.push({tone:'ok', icon:'check', t:`«${mat(r.materialId).titulo}» te espera en el mesón hasta el ${fDT(r.limite)}.`, href:'#/est/mis-prestamos'}));
  } else if (u.rol === 'BIBLIOTECARIO'){
    const sol = S.reservas.filter(r => r.estado === 'DISPONIBLE').length, atr = S.loans.filter(isAtrasado).length;
    if (sol) out.push({tone:'info', icon:'inbox', t:`${sol} solicitud(es) esperan retiro en el mesón.`, href:'#/bib/prestamo'});
    if (atr) out.push({tone:'bad', icon:'alert', t:`${atr} préstamo(s) atrasado(s).`, href:'#/bib/inicio'});
  } else {
    S.users.filter(isLocked).forEach(x => out.push({tone:'bad', icon:'lock', t:`Cuenta bloqueada: ${x.correo}`, href:'#/adm/usuarios'}));
    const den = S.audit.filter(a => a.tipo === 'ACCESO_DENEGADO' && Date.now() - a.fecha < 864e5).length;
    if (den) out.push({tone:'warn', icon:'shield', t:`${den} intento(s) de acceso denegado en las últimas 24 h.`, href:'#/adm/seguridad'});
  }
  return out;
}
function shell(u, p, content){
  const base = ROLES[u.rol].base, page = p[1] || 'inicio';
  const nav = NAV[u.rol].map(([k, l, ic, cu]) => {
    const on = p[0] === base && (page === k || (k === 'catalogo' && page === 'material'));
    return `<a href="#/${base}/${k}" class="${on ? 'on' : ''}">${I(ic)}<span>${esc(l)}</span>${cu ? `<span class="cu">${cu}</span>` : ''}</a>`;
  }).join('');
  const nts = notifs(u);
  const crumbTitle = (u.rol === "BIBLIOTECARIO" && page === "material") ? "Colección" : TITLES[page] || (u.rol === 'ESTUDIANTE' ? 'Inicio' : NAV[u.rol][0][1]);
  return `<div class="shell">
  <aside class="side">
    <div class="brand"><div class="logo">${BRAND_ICON}</div><div><b>Biblioteca Digital</b><small>INACAP · Santiago Centro</small></div></div>
    <div class="nav-label">Menú</div>
    <nav class="nav" aria-label="Menú principal">${nav}</nav>
    <div class="side-foot">
      <div class="rolecard">${avatar(u)}<div class="who"><b>${esc(u.nombre)}</b><small>${esc(ROLES[u.rol].nombre)}</small></div></div>
      <div class="switch" data-act="trace-toggle" role="switch" tabindex="0" aria-checked="${document.body.classList.contains('trace')}"><span>Modo revisión (CU/HU)</span><span class="track"></span></div>
      <div class="demo-note">Entorno de demostración · datos ficticios</div>
    </div>
  </aside>
  <div class="main">
    <header class="top">
      <div class="crumbs">${I('home')}<span>Biblioteca</span>${I('chev')}<b>${esc(crumbTitle)}</b></div>
      ${u.rol === 'ESTUDIANTE' ? `<form class="top-search" data-form="quick-search" role="search">${I('search')}<input name="q" placeholder="Buscar libros, autores o temas" aria-label="Buscar en el catálogo"></form>` : ''}
      <div class="top-right">
        <span class="chip-secure" title="En producción la conexión usa HTTPS con TLS 1.3 y HSTS">${I('lock')} Conexión segura</span>
        <span class="timer" title="La sesión se cierra tras ${CFG.sesionMin} minutos sin actividad">${I('clock')}<span id="ses-timer">${CFG.sesionMin}:00</span></span>
        <div class="dd-wrap"><button class="icon-btn" data-act="toggle-menu" data-m="bell" aria-label="Notificaciones">${I('bell')}${nts.length ? `<span class="dot">${nts.length}</span>` : ''}</button>
          <div class="dd" id="dd-bell"><div class="dd-h"><b>Notificaciones</b></div>${nts.length ? nts.map(n => `<a class="dd-item" href="${n.href}"><span class="ic tone-${n.tone}">${I(n.icon)}</span><span>${esc(n.t)}</span></a>`).join('') : '<div class="dd-empty">No tienes notificaciones nuevas.</div>'}</div></div>
        <div class="dd-wrap"><button class="user-btn" data-act="toggle-menu" data-m="user" aria-label="Menú de usuario">${avatar(u)}<span class="t"><b>${esc(first(u))} ${esc(u.nombre.split(' ')[1] || '')}</b><small>${esc(ROLES[u.rol].nombre)}</small></span>${I('chevd')}</button>
          <div class="dd" id="dd-user">
            <div class="dd-h"><div class="row">${avatar(u,'lg')}<div><b>${esc(u.nombre)}</b><div class="small muted">${esc(u.correo)}</div></div></div></div>
            <button class="dd-item" data-act="trace-toggle">${I('layers')}<span>Mostrar u ocultar códigos CU/HU</span></button>
            <button class="dd-item" data-act="logout">${I('logout')}<span>Cerrar sesión</span></button>
          </div></div>
      </div>
    </header>
    <main class="content" id="main">${content}</main>
  </div></div>`;
}
function closeMenus(){ document.querySelectorAll('.dd.open').forEach(d => d.classList.remove('open')); }
function pageHead(t, sub, tags, actions){
  return `<div class="ph"><div><h1>${esc(t)}</h1>${sub ? `<p>${sub}</p>` : ''}${tags && tags.length ? `<div class="tags">${tags.map(x => `<span class="tag">${x}</span>`).join('')}</div>` : ''}</div>${actions ? `<div class="actions">${actions}</div>` : ''}</div>`;
}
const emptyState = (icon, t, s) => `<div class="empty"><div class="ic">${I(icon)}</div><b>${esc(t)}</b>${s ? `<span>${esc(s)}</span>` : ''}</div>`;
function pg403(){
  return `<div class="card" style="max-width:620px;margin:40px auto 0"><div class="card-b" style="padding:34px;text-align:center">
  <div class="empty" style="padding:0 0 10px"><div class="ic" style="background:var(--bad-soft);color:var(--bad);border-color:#fecaca">${I('lock')}</div></div>
  <h1 style="font-size:1.4rem">Acceso denegado</h1>
  <p class="muted">Tu perfil no tiene permiso para ver esta página. El control se aplica en el servidor en cada solicitud, no solo ocultando el menú.</p>
  <div class="alert alert-warn" style="text-align:left">${I('shield')}<span>El intento quedó registrado en la auditoría de seguridad (evento ACCESO_DENEGADO).</span></div>
  <a class="btn btn-primary" href="#/${ROLES[cur().rol].base}/inicio">${I('home')} Volver a mi inicio</a></div></div>`;
}
const pgNoExiste = () => `<div class="card"><div class="card-b">${emptyState('search','Página no encontrada','La dirección no existe.')}<div style="text-align:center"><a class="btn" href="#/login">Volver a mi inicio</a></div></div></div>`;
