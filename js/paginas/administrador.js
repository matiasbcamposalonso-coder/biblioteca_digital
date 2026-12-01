/* administrador.js · Perfil Administrador: panel, usuarios y perfiles (CU14), reportes (CU16) y seguridad y auditoría (CU17). */
'use strict';

// =====================================================================
//  PERFIL ADMINISTRADOR
// =====================================================================
const EV_TONE = t => ['ACCESO_DENEGADO','BLOQUEO_CUENTA','LOGIN_BLOQUEADO','LOGIN_RECHAZADO'].includes(t) ? ['bad','shield'] : t === 'LOGIN_FALLIDO' ? ['warn','alert'] : t.startsWith('LOGIN_OK') || t.includes('ACTIV') ? ['ok','check'] : ['info','activity'];
function admInicio(){
  const u = cur(), act = S.users.filter(x => x.activo && !x.pendiente).length, bloq = S.users.filter(isLocked);
  const seg = S.audit.filter(a => ['LOGIN_FALLIDO','BLOQUEO_CUENTA','ACCESO_DENEGADO','LOGIN_BLOQUEADO'].includes(a.tipo) && Date.now() - a.fecha < 864e5);
  const mes = S.loans.filter(l => Date.now() - l.fechaPrestamo < 30*864e5).length;
  return pageHead(`Hola, ${first(u)}`, `${esc(u.cargo)} · Resumen de la biblioteca al ${fL(new Date())}`, []) + `
  <div class="grid g4">
    <div class="card kpi"><div class="ic">${I('users')}</div><div><div class="v">${act}</div><div class="l">Usuarios activos</div></div></div>
    <div class="card kpi"><div class="ic">${I('book')}</div><div><div class="v">${mes}</div><div class="l">Préstamos últimos 30 días</div></div></div>
    <div class="card kpi"><div class="ic ${bloq.length ? 'bad' : 'ok'}">${I('lock')}</div><div><div class="v">${bloq.length}</div><div class="l">Cuentas bloqueadas ahora</div></div></div>
    <div class="card kpi"><div class="ic ${seg.length ? 'warn' : 'ok'}">${I('shield')}</div><div><div class="v">${seg.length}</div><div class="l">Eventos de seguridad (24 h)</div></div></div>
  </div>
  <div class="tiles" style="margin:18px 0">
    <a class="tile" href="#/adm/usuarios"><span class="ic">${I('users')}</span><span><b>Usuarios y perfiles</b><small>Crea cuentas, cambia perfiles y restablece contraseñas.</small></span></a>
    <a class="tile" href="#/adm/reportes"><span class="ic">${I('chart')}</span><span><b>Reportes</b><small>Préstamos por período, categorías y títulos más pedidos.</small></span></a>
    <a class="tile" href="#/adm/seguridad"><span class="ic">${I('shield')}</span><span><b>Seguridad y auditoría</b><small>Revisa accesos, bloqueos y cambios registrados.</small></span></a>
  </div>
  <div class="grid g2" style="align-items:start">
    <div class="card"><div class="card-h"><div><h2>Cuentas bloqueadas</h2><p>Bloqueo temporal por ${CFG.maxIntentos} intentos fallidos.</p></div></div>
      ${bloq.length ? bloq.map(x => `<div class="list-row">${avatar(x)}<div class="body"><span class="title">${esc(x.nombre)}</span><div class="meta">${esc(x.correo)} · hasta las ${fT(x.bloqueadoHasta)}</div></div><button class="btn btn-sm" data-act="usr-unlock" data-id="${x.id}">${I('unlock')} Desbloquear</button></div>`).join('') : emptyState('check','No hay cuentas bloqueadas')}</div>
    <div class="card"><div class="card-h"><div><h2>Actividad de seguridad</h2><p>Últimos eventos relevantes.</p></div><a class="btn btn-sm" href="#/adm/seguridad">Ver registro</a></div>
      ${seg.length ? `<ul class="timeline">${seg.slice(0,6).map(a => { const [k, ic] = EV_TONE(a.tipo); return `<li><span class="ic tone-${k}">${I(ic)}</span><div><b>${esc(a.tipo)}</b><div class="muted">${esc(a.usuario)} · ${fDT(a.fecha)}</div></div></li>`; }).join('')}</ul>` : emptyState('shield','Sin eventos en las últimas 24 horas')}</div>
  </div>`;
}
function estadoUsuario(u){
  if (u.pendiente) return badge('info','Pendiente de activación');
  if (!u.activo) return badge('muted','Desactivado');
  if (isLocked(u)) return badge('bad', `Bloqueado hasta ${fT(u.bloqueadoHasta)}`);
  return badge('ok','Activo');
}
function admUsuarios(){
  const q = norm(ui.usr.q);
  const list = S.users.filter(u => (!ui.usr.rol || u.rol === ui.usr.rol) && (!q || norm(`${u.nombre} ${u.correo} ${u.matricula || ''}`).includes(q)));
  return pageHead('Usuarios y perfiles', 'Cada cambio queda registrado con fecha y responsable. El administrador nunca ve ni define contraseñas.', ['CU14','CU15','HU13'], `<button class="btn btn-primary" data-act="usr-nuevo">${I('plus')} Nuevo usuario</button>`) + `
  <div class="card"><div class="card-h">
    <form data-form="usr-filtrar" class="row" style="flex:1">
      <div class="field tight" style="flex:1;max-width:380px">${I('search')}<input name="q" value="${esc(ui.usr.q)}" placeholder="Buscar por nombre, correo o matrícula" style="margin:0" aria-label="Buscar usuario"></div>
      <select name="rol" style="width:auto;margin:0" aria-label="Filtrar por perfil" data-autosubmit><option value="">Todos los perfiles</option>${Object.entries(ROLES).map(([k,v]) => `<option value="${k}" ${ui.usr.rol === k ? 'selected' : ''}>${v.nombre}</option>`).join('')}</select>
      <button class="btn">Filtrar</button></form>
    <span class="small muted">${list.length} usuario(s)</span></div>
  <div class="tbl-wrap"><table><thead><tr><th>Usuario</th><th>Perfil</th><th>Estado</th><th>Último acceso</th><th style="text-align:right">Acciones</th></tr></thead><tbody>
  ${list.map(u => { const yo = u.id === cur().id; return `<tr><td><div class="row" style="flex-wrap:nowrap">${avatar(u)}<div><b>${esc(u.nombre)}</b>${yo ? ' <span class="small muted">(tú)</span>' : ''}<span class="sub">${esc(u.correo)}</span>${u.matricula ? `<span class="sub">Matrícula ${esc(u.matricula)}</span>` : ''}</div></div></td>
    <td><span class="pill r-${u.rol}">${esc(ROLES[u.rol].nombre)}</span></td><td>${estadoUsuario(u)}</td><td class="small" style="white-space:nowrap">${u.ultimoAcceso ? fDT(u.ultimoAcceso) : '<span class="muted">—</span>'}</td>
    <td><div class="row" style="gap:4px;justify-content:flex-end;flex-wrap:nowrap">
      ${isLocked(u) ? `<button class="btn btn-sm" data-act="usr-unlock" data-id="${u.id}">${I('unlock')} Desbloquear</button>` : ''}
      <button class="btn btn-sm btn-ghost btn-icon" data-act="usr-perfil" data-id="${u.id}" ${yo ? 'disabled title="No puedes cambiar tu propio perfil"' : 'title="Cambiar perfil"'} aria-label="Cambiar perfil de ${esc(u.nombre)}">${I('users')}</button>
      <button class="btn btn-sm btn-ghost btn-icon" data-act="usr-reset" data-id="${u.id}" title="Restablecer contraseña" aria-label="Restablecer contraseña de ${esc(u.nombre)}">${I('key')}</button>
      <button class="btn btn-sm ${u.activo ? 'btn-danger' : ''}" data-act="usr-toggle" data-id="${u.id}" ${yo ? 'disabled title="No puedes desactivar tu propia cuenta"' : ''}>${u.activo ? 'Desactivar' : 'Activar'}</button>
    </div></td></tr>`; }).join('') || `<tr><td colspan="5">${emptyState('search','Sin resultados')}</td></tr>`}
  </tbody></table></div></div>`;
}
function formUsuario(){
  return `<form data-form="usr-crear" novalidate><div class="fields">
    <label style="grid-column:1/-1">Nombre completo *<input name="nombre" required maxlength="80"></label>
    <label style="grid-column:1/-1">Correo institucional *<input name="correo" type="email" required></label>
    <label>Perfil *<select name="rol">${Object.entries(ROLES).map(([k,v]) => `<option value="${k}">${v.nombre}</option>`).join('')}</select></label>
    <label>Matrícula (estudiantes)<input name="matricula" placeholder="2026-0001"></label>
    <label style="grid-column:1/-1">Carrera o cargo<input name="carrera"></label></div>
    <div class="alert alert-info">${I('mail')}<span>Se enviará un enlace de activación (válido ${CFG.tokenHoras} h, un solo uso) para que la persona defina una contraseña que cumpla la política de seguridad<span class="tr"> (CU15)</span>.</span></div>
    <div class="modal-foot"><button type="button" class="btn" data-act="modal-close">Cancelar</button><button class="btn btn-primary" type="submit">Crear y enviar enlace</button></div></form>`;
}
function filtroRep(){
  const hasta = ui.rep.hasta ? new Date(ui.rep.hasta + 'T23:59:59') : new Date();
  const desde = ui.rep.desde ? new Date(ui.rep.desde + 'T00:00:00') : addD(day0(new Date()), -29);
  return {desde, hasta};
}
function barsV(data, h){
  const w = Math.max(940, data.length * 22), max = Math.max(1, ...data.map(d => d.v)), bw = (w - 40) / data.length;
  const grid = [0, .5, 1].map(f => `<line x1="30" x2="${w}" y1="${h - f*(h-16)}" y2="${h - f*(h-16)}" stroke="#eef2f6"/><text x="0" y="${h - f*(h-16) + 4}">${Math.round(max*f)}</text>`).join('');
  return `<svg class="chart" viewBox="0 0 ${w} ${h + 34}" width="100%" role="img" aria-label="Préstamos por día">${grid}
    ${data.map((d, i) => { const bh = d.v / max * (h - 16); const x = 34 + i*bw;
      return `<rect x="${x}" y="${h - bh}" width="${Math.max(4, bw - 7)}" height="${bh}" rx="4" fill="var(--accent)" opacity=".88"><title>${d.l}: ${d.v} préstamo(s)</title></rect>
      ${i % Math.ceil(data.length / 10) === 0 ? `<text x="${x}" y="${h + 18}">${d.l}</text>` : ''}`; }).join('')}
  </svg>`;
}
function barsH(data){
  const max = Math.max(1, ...data.map(d => d.v));
  return data.map(d => `<div class="hbar"><div class="row"><span>${esc(d.l)}</span><span class="spacer"></span><b>${d.v}</b></div>
    <div class="meter"><span style="width:${d.v / max * 100}%;background:var(--accent)"></span></div></div>`).join('');
}
function admReportes(){
  const {desde, hasta} = filtroRep();
  const enRango = S.loans.filter(l => l.fechaPrestamo >= desde && l.fechaPrestamo <= hasta);
  const devs = S.loans.filter(l => l.fechaDevolucion && l.fechaDevolucion >= desde && l.fechaDevolucion <= hasta);
  const usuarios = new Set(enRango.map(l => l.userId));
  const resN = S.reservas.filter(r => r.fechaSolicitud >= desde && r.fechaSolicitud <= hasta).length;
  const dias = []; for (let d = day0(desde); d <= hasta; d = addD(d, 1)) dias.push({l: `${pad(d.getDate())}/${pad(d.getMonth()+1)}`, v: enRango.filter(l => diffD(l.fechaPrestamo, d) === 0).length});
  const porCat = {}; const porMat = {};
  enRango.forEach(l => { const m = matOfLoan(l); porCat[m.categoria] = (porCat[m.categoria] || 0) + 1; porMat[m.id] = (porMat[m.id] || 0) + 1; });
  const cats = Object.entries(porCat).map(([l, v]) => ({l, v})).sort((a,b) => b.v - a.v);
  const top = Object.entries(porMat).sort((a,b) => b[1] - a[1]).slice(0, 5);
  return pageHead('Reportes y estadísticas', `Uso de la biblioteca entre el ${fL(desde)} y el ${fL(hasta)}. Solo el perfil Administrador puede verlos.`, ['CU16','HU12'], `<button type="button" class="btn" disabled title="Planificado para la próxima versión (HU16)">${I('download')} Exportar PDF / CSV · próximamente</button>`) + `
  <div class="card" style="margin-bottom:16px"><div class="card-b"><form data-form="rep-filtrar" class="row" style="align-items:flex-end">
    <label style="margin:0">Desde<input name="desde" type="date" value="${isoDate(desde)}"></label>
    <label style="margin:0">Hasta<input name="hasta" type="date" value="${isoDate(hasta)}"></label>
    <button class="btn btn-primary">Aplicar</button>
    <span class="spacer"></span><span class="small muted">Los datos coinciden con los préstamos registrados.</span></form></div></div>
  <div class="grid g4">
    <div class="card kpi"><div class="ic">${I('out')}</div><div><div class="v">${enRango.length}</div><div class="l">Préstamos en el período</div></div></div>
    <div class="card kpi"><div class="ic ok">${I('ret')}</div><div><div class="v">${devs.length}</div><div class="l">Devoluciones</div></div></div>
    <div class="card kpi"><div class="ic">${I('users')}</div><div><div class="v">${usuarios.size}</div><div class="l">Estudiantes con préstamos</div></div></div>
    <div class="card kpi"><div class="ic">${I('clock')}</div><div><div class="v">${resN}</div><div class="l">Reservas y solicitudes</div></div></div>
  </div>
  <div class="card" style="margin:16px 0"><div class="card-h"><div><h2>Préstamos por día</h2><p>Cantidad de préstamos registrados cada día.</p></div></div><div class="card-b">${dias.length <= 120 ? barsV(dias, 170) : '<p class="muted">Selecciona un período de hasta 120 días para ver el gráfico diario.</p>'}</div></div>
  <div class="grid g2" style="align-items:start">
    <div class="card"><div class="card-h"><h2>Préstamos por categoría</h2></div><div class="card-b">${cats.length ? barsH(cats) : '<p class="muted">Sin datos en el período.</p>'}</div></div>
    <div class="card"><div class="card-h"><h2>Títulos más solicitados</h2></div>${top.length ? top.map(([id, v], i) => { const m = mat(id); return `<div class="list-row"><b style="width:18px;color:var(--muted)">${i+1}</b>${cover(m,'xs')}<div class="body"><span class="title">${esc(m.titulo)}</span><div class="meta">${esc(m.autor)}</div></div><b>${v}</b></div>`; }).join('') : emptyState('chart','Sin datos en el período')}</div>
  </div>`;
}
const TIPOS_SEG = ['LOGIN_FALLIDO','BLOQUEO_CUENTA','LOGIN_BLOQUEADO','ACCESO_DENEGADO','LOGIN_RECHAZADO'];
function admSeguridad(){
  const tab = ui.segTab;
  return pageHead('Seguridad y auditoría', 'Registro de eventos (solo lectura) y controles de seguridad del sistema.', ['CU17','HU01','HU13','HU19']) + `
  <div class="tabs" role="tablist">
    <button role="tab" class="${tab === 'auditoria' ? 'on' : ''}" data-act="seg-tab" data-t="auditoria">${I('list')} Registro de auditoría</button>
    <button role="tab" class="${tab === 'controles' ? 'on' : ''}" data-act="seg-tab" data-t="controles">${I('shield')} Controles de seguridad</button>
  </div>${tab === 'auditoria' ? segAuditoria() : segControles()}`;
}
function segAuditoria(){
  const tipos = [...new Set(S.audit.map(a => a.tipo))].sort(), q = norm(ui.aud.q);
  const list = S.audit.filter(a => (!ui.aud.tipo || a.tipo === ui.aud.tipo) && (!q || norm(`${a.usuario} ${a.detalle}`).includes(q)));
  return `<div class="card"><div class="card-h"><form data-form="aud-filtrar" class="row" style="flex:1">
    <select name="tipo" style="width:auto;margin:0" aria-label="Tipo de evento" data-autosubmit><option value="">Todos los eventos</option>${tipos.map(t => `<option ${t === ui.aud.tipo ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <div class="field tight" style="flex:1;max-width:360px">${I('search')}<input name="q" value="${esc(ui.aud.q)}" placeholder="Buscar por usuario o detalle" style="margin:0" aria-label="Buscar en auditoría"></div><button class="btn">Filtrar</button></form>
    <span class="small muted" style="display:inline-flex;gap:6px;align-items:center">${I('lock')} ${list.length} evento(s) · solo lectura</span></div>
  <div class="tbl-wrap"><table><thead><tr><th>Fecha y hora</th><th>Evento</th><th>Usuario</th><th>Detalle</th><th>IP</th></tr></thead><tbody>
  ${list.slice(0, 250).map(a => `<tr><td style="white-space:nowrap">${fDT(a.fecha)}</td><td>${badge(TIPOS_SEG.includes(a.tipo) ? 'bad' : a.tipo.startsWith('LOGIN_OK') ? 'ok' : 'info', a.tipo)}</td><td class="small">${esc(a.usuario)}</td><td>${esc(a.detalle)}</td><td class="mono" style="white-space:nowrap">${a.ip}</td></tr>`).join('')}</tbody></table></div></div>`;
}
function segControles(){
  const A = ui.aes;
  const item = (ic, t, s) => `<div class="sec-item"><span class="ic">${I(ic)}</span><div><b>${t}</b><span>${s}</span></div></div>`;
  return `<div class="sec-grid">
  <div class="card"><div class="card-h"><h2>Autenticación</h2>${badge('ok','Activo')}</div><div class="card-b" style="padding-top:4px;padding-bottom:4px">
    ${item('lock', 'Bloqueo por intentos<span class="tr"> (CU03)</span>', `Bloqueo de ${CFG.bloqueoMin} min tras ${CFG.maxIntentos} intentos fallidos y alerta por correo.`)}
    ${item('info', 'Mensajes genéricos', 'El sistema no revela si un correo está registrado.')}
    ${item('key', 'Contraseña segura<span class="tr"> (CU15)</span>', '10+ caracteres, mayúscula, minúscula, número y símbolo; sin datos personales ni claves comunes.')}
    ${item('mail', 'Recuperación segura<span class="tr"> (CU02)</span>', `Enlace de un solo uso válido por ${CFG.tokenHoras} h; anula los enlaces anteriores.`)}
    ${item('clock', 'Sesión con tiempo límite', `Cierre automático tras ${CFG.sesionMin} min de inactividad.`)}
  </div></div>
  <div class="card"><div class="card-h"><h2>Cifrado y control de acceso</h2>${badge('ok','Activo')}</div><div class="card-b" style="padding-top:4px;padding-bottom:4px">
    ${item('lock', 'Cifrado en tránsito', 'HTTPS con TLS 1.3, HSTS y cookies de sesión Secure, HttpOnly y SameSite=Strict.')}
    ${item('layers', 'Cifrado en reposo', 'Base de datos y respaldos cifrados con AES-256; campos sensibles cifrados.')}
    ${item('key', 'Contraseñas con hash', `PBKDF2-SHA256 con sal única (${CFG.iteraciones.toLocaleString('es-CL')} iteraciones en este prototipo). Nunca en texto plano.`)}
    ${item('users', 'Acceso por perfil', 'Cada operación verifica el perfil en el servidor; un intento indebido responde 403 y queda auditado.')}
    ${item('list', 'Auditoría', 'Accesos, bloqueos, cambios de perfil, préstamos y devoluciones con fecha, usuario e IP.')}
  </div></div></div>
  <div class="card" style="margin-top:16px"><div class="card-h"><div><h2>Así se guardan las contraseñas</h2><p>Valores reales que el prototipo almacenó para cada cuenta. A partir del hash no se puede obtener la contraseña original.</p></div></div>
  <div class="tbl-wrap"><table><thead><tr><th>Usuario</th><th>Valor almacenado</th></tr></thead><tbody>${S.users.map(u => `<tr><td class="small" style="white-space:nowrap">${esc(u.correo)}</td><td class="mono wrap">${u.hash ? `pbkdf2_sha256$${CFG.iteraciones}$${esc(u.salt)}$${esc(u.hash)}` : '(sin contraseña: pendiente de activación)'}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="card" style="margin-top:16px"><div class="card-h"><div><h2>Cifrado de un dato en reposo (AES-256-GCM)</h2><p>Demostración en vivo. En producción la clave la custodia el servidor, nunca el navegador.</p></div></div><div class="card-b">
  <form data-form="aes" novalidate><label>Dato sensible de ejemplo<textarea name="txt">${esc(A ? A.plain : 'RUT 12.345.678-5 · Fono +56 9 1234 5678 · Historial de préstamos')}</textarea></label>
  <div class="row"><button class="btn btn-primary">${I('lock')} Cifrar</button>${A && A.ct ? `<button type="button" class="btn" data-act="aes-dec">${I('unlock')} Descifrar</button>` : ''}</div></form>
  ${A && A.ct ? `<div class="pwbox" style="margin-top:14px"><div class="small muted">Vector de inicialización</div><div class="mono wrap">${esc(A.iv)}</div><div class="small muted" style="margin-top:8px">Texto cifrado (lo que queda guardado)</div><div class="mono wrap">${esc(A.ct)}</div></div>` : ''}
  ${A && A.dec ? `<div class="alert alert-ok">${I('check')}<span>Descifrado con la clave correcta: «${esc(A.dec)}»</span></div>` : ''}
  </div></div>`;
}
