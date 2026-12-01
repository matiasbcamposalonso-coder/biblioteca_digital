/* sesion.js · Inicio y cierre de sesión, y cierre automático por inactividad. */
'use strict';

// ---------- Sesión ----------
function iniciarSesion(u){
  S.session = {userId: u.id, inicio: Date.now(), ultima: Date.now()};
  u.intentos = 0; u.bloqueadoHasta = null; u.ultimoAcceso = new Date();
  log('LOGIN_OK', `Inicio de sesión correcto (${ROLES[u.rol].nombre})`, u.correo);
  go('#/' + ROLES[u.rol].base + '/inicio');
}
function cerrarSesion(msg){
  const u = cur(); if (u) log('LOGOUT', msg ? 'Sesión cerrada por inactividad' : 'Cierre de sesión', u.correo);
  S.session = null; ui.login.msg = msg ? {k:'info', t: msg} : {k:'ok', t:'Cerraste sesión correctamente.'};
  closeModal(); go('#/login');
}
['click','keydown','pointermove'].forEach(ev => document.addEventListener(ev, () => { if (S.session) S.session.ultima = Date.now(); }, {passive:true}));
setInterval(() => {
  if (!S.session) return;
  const rest = CFG.sesionMin*60000 - (Date.now() - S.session.ultima);
  if (rest <= 0) return cerrarSesion(`Tu sesión se cerró por ${CFG.sesionMin} minutos de inactividad. Vuelve a ingresar.`);
  const el = document.getElementById('ses-timer');
  if (el) el.textContent = `${Math.floor(rest/60000)}:${pad(Math.floor(rest/1000)%60)}`;
}, 1000);
