/* acciones.js · Acciones de botones y formularios (ACT y FORM) y escucha de eventos del navegador. */
'use strict';

// =====================================================================
//  ACCIONES (clics) Y FORMULARIOS
// =====================================================================
const ACT = {
  'modal-close': closeModal,
  'confirm-yes': () => { const f = pendingConfirm; closeModal(); if (f) f(); },
  'logout': () => cerrarSesion(),
  'toggle-menu': d => { const el = document.getElementById('dd-' + d.m); const was = el.classList.contains('open'); closeMenus(); if (!was) el.classList.add('open'); },
  'trace-toggle': () => { setTrace(!document.body.classList.contains('trace')); closeMenus(); const sw = document.querySelector('.switch'); if (sw) sw.setAttribute('aria-checked', document.body.classList.contains('trace')); },
  'pw-toggle': (d, el) => { const i = el.parentElement.querySelector('input'); const v = i.type === 'password'; i.type = v ? 'text' : 'password'; el.textContent = v ? 'Ocultar' : 'Mostrar'; },
  'demo-fill': d => { const f = document.querySelector('form[data-form=login]'); f.correo.value = d.c; f.clave.value = d.k; f.querySelector('button[type=submit]').focus(); },
  'mail-open-drawer': () => { renderMails(); document.getElementById('mail-drawer').classList.add('open'); S.mails.forEach(m => m.leido = true); updFab(); },
  'mail-close-drawer': () => document.getElementById('mail-drawer').classList.remove('open'),
  'mail-link': d => { document.getElementById('mail-drawer').classList.remove('open'); if (S.session && d.l.startsWith('#/restablecer')) { toast('Abriste un enlace de restablecimiento: se cerró tu sesión actual.', 'warn'); log('LOGOUT', 'Cierre de sesión al abrir enlace de restablecimiento'); S.session = null; } go(d.l); },
  'demo-reset': () => { borrarDatosGuardados(); try { history.replaceState(null, '', '#/login'); } catch (e) {} location.reload(); },
  'job-diario': () => {
    let n = 0;
    for (const l of S.loans.filter(l => l.estado === 'VIGENTE')){
      const d = diffD(new Date(), l.fechaVencimiento), u = userById(l.userId), m = matOfLoan(l);
      if (d >= 0 && d <= 2 && l.avisado !== isoDate(new Date())){
        l.avisado = isoDate(new Date()); n++;
        mail(u.correo, 'Tu préstamo vence pronto', `Hola ${first(u)}:\n\n«${m.titulo}» (ejemplar ${l.codigo}) vence el ${fD(l.fechaVencimiento)}. Devuélvelo a tiempo para evitar atrasos.`);
      }
    }
    mantenimiento();
    log('TAREA_AVISOS', `Tarea diaria ejecutada: ${n} aviso(s) de vencimiento enviados`, 'sistema');
    renderMails(); toast(`Tarea diaria ejecutada: ${n} aviso(s) de vencimiento enviados.`, 'ok'); if (S.session) render();
  },
  // ----- estudiante -----
  'cat-chip': d => { ui.cat = {q:'', cat:d.c, autor:'', desde:'', hasta:'', disp:false, orden:'rel'}; go('#/est/catalogo'); },
  'cat-clear': () => { ui.cat = {q:'', cat:'', autor:'', desde:'', hasta:'', disp:false, orden: ui.cat.orden}; render(); },
  'cat-unset': d => { ui.cat[d.k] = d.k === 'disp' ? false : ''; render(); },
  'est-solicitar': d => {
    const m = mat(d.id);
    confirmar('Solicitar préstamo', `<div class="row" style="flex-wrap:nowrap;align-items:flex-start;gap:16px">${cover(m,'md')}<div><b>${esc(m.titulo)}</b><p class="muted small">${esc(m.autor)}</p><p>Apartaremos un ejemplar a tu nombre por <b>${CFG.horasRetiro} horas</b>. Retíralo en el mesón presentando tu credencial; si no lo retiras a tiempo, la solicitud expira.</p></div></div>`, 'Confirmar solicitud', '', () => {
      const u = cur(), e = estadoAlumno(u); if (!e.ok) return toast(e.t, 'bad');
      const c = copiesOf(m.id).find(c => c.estado === 'DISPONIBLE'); if (!c) { toast('Otro usuario tomó el último ejemplar. Puedes reservarlo.', 'warn'); return render(); }
      c.estado = 'RESERVADO';
      const r = {id: uid('R'), materialId: m.id, userId: u.id, fechaSolicitud: new Date(), estado: 'DISPONIBLE', codigo: c.codigo, limite: new Date(Date.now() + CFG.horasRetiro*3600e3)};
      S.reservas.push(r);
      log('SOLICITUD_PRESTAMO', `Solicitud de «${m.titulo}» (ejemplar ${c.codigo} apartado)`);
      mail(u.correo, 'Solicitud registrada', `Hola ${first(u)}:\n\nApartamos el ejemplar ${c.codigo} de «${m.titulo}».\nRetíralo en el mesón antes del ${fDT(r.limite)}.`);
      toast('Solicitud registrada. Te enviamos el detalle por correo.', 'ok'); render();
    });
  },
  'est-reservar': d => {
    const m = mat(d.id), pos = colaOf(m.id).length + 1;
    confirmar('Reservar material', `<div class="row" style="flex-wrap:nowrap;align-items:flex-start;gap:16px">${cover(m,'md')}<div><b>${esc(m.titulo)}</b><p class="muted small">${esc(m.autor)}</p><p>Te unirás a la cola en la posición <b>${pos}</b>. Cuando se devuelva un ejemplar te avisaremos por correo y tendrás ${CFG.horasRetiro} horas para retirarlo.</p></div></div>`, 'Confirmar reserva', '', () => {
      const u = cur(), e = estadoAlumno(u); if (!e.ok) return toast(e.t, 'bad');
      S.reservas.push({id: uid('R'), materialId: m.id, userId: u.id, fechaSolicitud: new Date(), estado: 'ACTIVA', codigo: null, limite: null});
      log('RESERVA_CREADA', `Reserva de «${m.titulo}» (posición ${pos})`);
      mail(u.correo, 'Reserva registrada', `Hola ${first(u)}:\n\nQuedaste en la posición ${pos} de la cola de «${m.titulo}». Te avisaremos cuando esté disponible.`);
      toast(`Reserva registrada: posición ${pos} en la cola.`, 'ok'); render();
    });
  },
  'est-cancelar': d => {
    const r = S.reservas.find(x => x.id === d.id), m = mat(r.materialId);
    confirmar('Cancelar reserva', `<p>¿Seguro que quieres cancelar tu ${r.estado === 'DISPONIBLE' ? 'solicitud' : 'reserva'} de <b>«${esc(m.titulo)}»</b>? El turno pasará a la siguiente persona.</p>`, 'Sí, cancelar', 'btn-danger', () => {
      if (r.userId !== cur().id) return toast('Operación no permitida.', 'bad');
      const estabaLista = r.estado === 'DISPONIBLE'; r.estado = 'CANCELADA';
      log('RESERVA_CANCELADA', `Cancelación de «${m.titulo}»`);
      let msg = 'Reserva cancelada.';
      if (estabaLista){ const next = asignarSiguiente(copy(r.codigo)); if (next) msg += ' Se avisó a la siguiente persona de la cola.'; }
      toast(msg, 'ok'); render();
    });
  },
  // ----- bibliotecario -----
  'bib-cargar': d => { const r = S.reservas.find(x => x.id === d.id); ui.pres = {est: userById(r.userId).matricula, cod: r.codigo, check: null, recibo: null}; ui.pres.check = verificarPrestamo(ui.pres.est, ui.pres.cod); render(); },
  'bib-confirmar': () => {
    const P = ui.pres, ch = verificarPrestamo(P.est, P.cod);
    if (!ch.ok){ P.check = ch; toast('La verificación cambió; revisa el resultado.', 'bad'); return render(); }
    const c = copy(ch.cod), e = userById(ch.estId), m = mat(c.materialId);
    const l = {id: uid('P'), codigo: c.codigo, userId: e.id, bibId: cur().id, fechaPrestamo: new Date(), fechaVencimiento: ch.venc, fechaDevolucion: null, estado: 'VIGENTE'};
    S.loans.push(l); c.estado = 'PRESTADO';
    S.reservas.filter(r => r.userId === e.id && r.materialId === m.id && ['ACTIVA','DISPONIBLE'].includes(r.estado)).forEach(r => r.estado = 'CUMPLIDA');
    log('PRESTAMO_REGISTRADO', `«${m.titulo}» (${c.codigo}) a ${e.correo}, vence ${fD(l.fechaVencimiento)}`);
    mail(e.correo, 'Comprobante de préstamo', `Hola ${first(e)}:\n\nRegistramos el préstamo de «${m.titulo}» (ejemplar ${c.codigo}).\nFecha de devolución: ${fD(l.fechaVencimiento)}.`);
    ui.pres = {est: '', cod: '', check: null, recibo: l.id}; toast('Préstamo registrado.', 'ok'); render();
  },
  'bib-nuevo': () => { ui.pres = {est: '', cod: '', check: null, recibo: null}; render(); },
  'bib-dev-cargar': d => { ui.dev = {cod: d.cod, res: null}; render(); },
  'bib-dev-nueva': () => { ui.dev = {cod: '', res: null}; render(); },
  'bib-devolver': d => {
    const l = S.loans.find(x => x.id === d.id); if (!l || l.estado !== 'VIGENTE') return render();
    const c = copy(l.codigo), m = mat(c.materialId), e = userById(l.userId), atr = isAtrasado(l) ? diffD(l.fechaVencimiento, new Date()) : 0;
    l.estado = 'DEVUELTO'; l.fechaDevolucion = new Date();
    const next = asignarSiguiente(c);
    log('DEVOLUCION_REGISTRADA', `«${m.titulo}» (${c.codigo}) devuelto por ${e.correo}${atr ? `, con ${atr} día(s) de atraso` : ''}`);
    ui.dev = {cod: '', res: `«${m.titulo}» (${c.codigo}) devuelto por ${e.nombre}${atr ? ` con ${atr} día(s) de atraso` : ' a tiempo'}. ` + (next ? `El ejemplar quedó apartado para ${userById(next.userId).nombre}, a quien se le envió un aviso automático por correo.` : 'El ejemplar quedó disponible en el catálogo.')};
    toast(next ? `Devolución registrada. Se notificó a ${userById(next.userId).nombre}.` : 'Devolución registrada.', 'ok'); render();
  },
  'mat-nuevo': () => openModal('Nuevo material', formMaterial()),
  'mat-editar': d => openModal('Editar material', formMaterial(mat(d.id))),
  'mat-copias': d => modalCopias(d.id),
  'cp-estado': d => { const c = copy(d.cod); c.estado = d.e; log('EJEMPLAR_ACTUALIZADO', `${c.codigo} → ${COPY_EST[d.e][1]}`); if (d.e === 'DISPONIBLE') asignarSiguiente(c); modalCopias(c.materialId); render(); },
  'cp-baja': d => {
    const c = copy(d.cod);
    if (['PRESTADO','RESERVADO'].includes(c.estado)) return toast('No se puede dar de baja un ejemplar prestado o apartado.', 'bad');
    const mid = c.materialId;
    if (copiesOf(mid).length === 1) return toast('Un material debe tener al menos un ejemplar. Si ya no existe, da de baja el material completo con el área de colecciones.', 'warn');
    c.estado = 'DE_BAJA'; log('EJEMPLAR_BAJA', `${c.codigo} dado de baja («${mat(mid).titulo}»)`); toast(`Ejemplar ${c.codigo} dado de baja.`, 'ok'); modalCopias(mid); render();
  },
  'cp-agregar': d => {
    const n = S.copies.length + 1, c = {codigo: 'INV-' + String(n).padStart(4,'0'), materialId: d.id, estado: 'DISPONIBLE', ubicacion: 'Recepción (por ubicar)'};
    S.copies.push(c); log('EJEMPLAR_CREADO', `${c.codigo} agregado a «${mat(d.id).titulo}»`); asignarSiguiente(c); toast(`Ejemplar ${c.codigo} agregado.`, 'ok'); modalCopias(d.id); render();
  },
  // ----- administrador -----
  'usr-nuevo': () => openModal('Nuevo usuario', formUsuario()),
  'usr-perfil': d => {
    const u = userById(d.id);
    openModal(`Cambiar perfil`, `<form data-form="usr-perfil" data-id="${u.id}" novalidate>
      <div class="row" style="margin-bottom:14px;flex-wrap:nowrap">${avatar(u,'lg')}<div><b>${esc(u.nombre)}</b><div class="small muted">${esc(u.correo)} · perfil actual: ${ROLES[u.rol].nombre}</div></div></div>
      <label>Nuevo perfil<select name="rol">${Object.entries(ROLES).map(([k,v]) => `<option value="${k}" ${k === u.rol ? 'selected' : ''}>${v.nombre}</option>`).join('')}</select></label>
      <label>Motivo del cambio *<input name="motivo" required maxlength="140" placeholder="Ej.: cambio de funciones aprobado por jefatura"></label>
      <div class="alert alert-info">${I('list')}<span>El cambio queda registrado con fecha, responsable y motivo.</span></div>
      <div class="modal-foot"><button type="button" class="btn" data-act="modal-close">Cancelar</button><button class="btn btn-primary">Guardar cambio</button></div></form>`);
  },
  'usr-toggle': d => {
    const u = userById(d.id); if (u.id === cur().id) return;
    confirmar(u.activo ? 'Desactivar usuario' : 'Activar usuario', `<p>${u.activo ? 'La persona no podrá iniciar sesión hasta que se reactive la cuenta. Sus registros se conservan.' : 'La persona podrá volver a iniciar sesión.'}</p><div class="row" style="flex-wrap:nowrap">${avatar(u)}<div><b>${esc(u.nombre)}</b><div class="small muted">${esc(u.correo)}</div></div></div>`, u.activo ? 'Desactivar' : 'Activar', u.activo ? 'btn-danger' : '', () => {
      u.activo = !u.activo; log(u.activo ? 'USUARIO_ACTIVADO' : 'USUARIO_DESACTIVADO', u.correo); toast(`Cuenta ${u.activo ? 'activada' : 'desactivada'}.`, 'ok'); render();
    });
  },
  'usr-reset': d => {
    const u = userById(d.id);
    confirmar('Restablecer contraseña', `<p>Se enviará a <b>${esc(u.correo)}</b> un enlace de un solo uso (válido ${CFG.tokenHoras} h) para crear una nueva contraseña. Los enlaces anteriores quedan anulados.</p><p class="muted small">Tú no verás ni definirás la contraseña.</p>`, 'Enviar enlace', '', () => {
      const tk = crearToken(u, u.pendiente ? 'ACTIVACION' : 'RECUPERACION');
      mail(u.correo, 'Restablecimiento de contraseña solicitado por la biblioteca', `Hola ${first(u)}:\n\nLa administración de la biblioteca inició el restablecimiento de tu contraseña. Usa este enlace (válido ${CFG.tokenHoras} horas, un solo uso).`, '#/restablecer/' + tk, 'Crear nueva contraseña');
      log('RESTABLECIMIENTO_ADMIN', `Enlace de restablecimiento enviado a ${u.correo}`); toast('Enlace enviado. Puedes verlo en «Bandeja de correo».', 'ok'); render();
    });
  },
  'usr-unlock': d => { const u = userById(d.id); u.bloqueadoHasta = null; u.intentos = 0; log('DESBLOQUEO_CUENTA', `Cuenta ${u.correo} desbloqueada manualmente`); toast('Cuenta desbloqueada.', 'ok'); render(); },
  'seg-tab': d => { ui.segTab = d.t; render(); },
  'aes-dec': async () => {
    const A = ui.aes; const pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv: fromB64(A.iv)}, A.key, fromB64(A.ct));
    A.dec = td.decode(pt); render();
  }
};
const FORM = {
  'login': onLogin,
  'recuperar': onRecuperar,
  'restablecer': onRestablecer,
  'quick-search': d => { ui.cat = {q: d.q || '', cat:'', autor:'', desde:'', hasta:'', disp:false, orden:'rel'}; go('#/est/catalogo'); },
  'cat-search': d => { Object.assign(ui.cat, {q: d.q || '', cat: d.cat || '', autor: d.autor || '', desde: d.desde || '', hasta: d.hasta || '', disp: !!d.disp, orden: d.orden || 'rel'}); render(); },
  'bib-verificar': d => {
    ui.pres.est = (d.est || '').trim(); ui.pres.cod = (d.cod || '').trim(); ui.pres.recibo = null;
    if (!ui.pres.est || !ui.pres.cod) { toast('Completa la matrícula o el correo y el código del ejemplar.', 'bad'); return; }
    ui.pres.check = verificarPrestamo(ui.pres.est, ui.pres.cod); render();
  },
  'bib-dev-buscar': d => { ui.dev = {cod: (d.cod || '').trim(), res: null}; render(); },
  'mat-buscar': d => { ui.mat.q = d.q || ''; render(); },
  'mat-guardar': (d, f) => {
    const err = [];
    ['titulo','autor','isbn','categoria','anio'].forEach(k => { if (!String(d[k] || '').trim()) err.push(k); });
    const digits = String(d.isbn || '').replace(/[^0-9Xx]/g, '');
    if (d.isbn && ![10, 13].includes(digits.length)) err.push('ISBN (debe tener 10 o 13 dígitos)');
    const an = +d.anio; if (d.anio && (an < 1450 || an > new Date().getFullYear())) err.push('año');
    if (!f.dataset.id && (+d.n < 1 || +d.n > 50)) err.push('n.º de ejemplares (1 a 50)');
    if (err.length) return toast('Revisa los campos: ' + err.join(', ') + '.', 'bad');
    if (f.dataset.id){
      const m = mat(f.dataset.id); Object.assign(m, {titulo: d.titulo.trim(), autor: d.autor.trim(), isbn: d.isbn.trim(), categoria: d.categoria.trim(), anio: an, formato: d.formato, desc: (d.desc || '').trim()});
      log('MATERIAL_EDITADO', `«${m.titulo}»`); toast('Material actualizado.', 'ok');
    } else {
      const m = {id: uid('M'), titulo: d.titulo.trim(), autor: d.autor.trim(), isbn: d.isbn.trim(), categoria: d.categoria.trim(), anio: an, formato: d.formato, desc: (d.desc || '').trim()};
      S.materials.push(m);
      for (let i = 0; i < +d.n; i++) S.copies.push({codigo: 'INV-' + String(S.copies.length + 1).padStart(4,'0'), materialId: m.id, estado: 'DISPONIBLE', ubicacion: 'Recepción (por ubicar)'});
      log('MATERIAL_CREADO', `«${m.titulo}» con ${d.n} ejemplar(es)`); toast(`Material creado con ${d.n} ejemplar(es). Ya aparece en el catálogo.`, 'ok');
    }
    closeModal(); render();
  },
  'usr-filtrar': d => { ui.usr = {q: d.q || '', rol: d.rol || ''}; render(); },
  'usr-crear': d => {
    const correo = (d.correo || '').trim().toLowerCase(), err = [];
    if (!(d.nombre || '').trim()) err.push('nombre');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) err.push('correo válido');
    if (S.users.some(u => norm(u.correo) === norm(correo))) err.push('el correo ya está registrado');
    if (d.rol === 'ESTUDIANTE' && !/^\d{4}-\d{4}$/.test((d.matricula || '').trim())) err.push('matrícula con formato 2026-0001');
    if (err.length) return toast('Revisa: ' + err.join(', ') + '.', 'bad');
    const u = {id: uid('U'), nombre: d.nombre.trim(), correo, rol: d.rol, activo: true, pendiente: true, intentos: 0, bloqueadoHasta: null, ultimoAcceso: null, creado: new Date(), salt: null, hash: null,
      matricula: d.rol === 'ESTUDIANTE' ? d.matricula.trim() : undefined, carrera: d.carrera || '', cargo: d.carrera || '', sede: 'Santiago Centro', turno: 'Mañana'};
    S.users.push(u);
    const tk = crearToken(u, 'ACTIVACION');
    mail(u.correo, 'Activa tu cuenta de la Biblioteca Digital', `Hola ${first(u)}:\n\nSe creó tu cuenta con perfil ${ROLES[u.rol].nombre}. Para activarla, crea tu contraseña con este enlace (válido ${CFG.tokenHoras} horas, un solo uso).`, '#/restablecer/' + tk, 'Activar mi cuenta');
    log('USUARIO_CREADO', `${u.correo} con perfil ${ROLES[u.rol].nombre}; enlace de activación enviado`);
    closeModal(); toast('Usuario creado. El enlace de activación está en «Bandeja de correo».', 'ok'); render();
  },
  'usr-perfil': (d, f) => {
    const u = userById(f.dataset.id);
    if (!(d.motivo || '').trim()) return toast('Indica el motivo del cambio.', 'bad');
    if (d.rol === u.rol) return toast('El perfil seleccionado es el mismo que el actual.', 'warn');
    const antes = ROLES[u.rol].nombre; u.rol = d.rol;
    log('CAMBIO_PERFIL', `${u.correo}: ${antes} → ${ROLES[u.rol].nombre}. Motivo: ${d.motivo.trim()}`);
    mail(u.correo, 'Tu perfil fue actualizado', `Hola ${first(u)}:\n\nTu perfil cambió de ${antes} a ${ROLES[u.rol].nombre}. Si crees que es un error, contacta a la biblioteca.`);
    closeModal(); toast('Perfil actualizado y registrado en la auditoría.', 'ok'); render();
  },
  'rep-filtrar': d => {
    if (d.desde && d.hasta && d.desde > d.hasta) return toast('La fecha «desde» debe ser anterior a «hasta».', 'bad');
    ui.rep = {desde: d.desde, hasta: d.hasta}; render();
  },
  'aud-filtrar': d => { ui.aud = {tipo: d.tipo || '', q: d.q || ''}; render(); },
  'aes': async d => {
    if (!HAS_CRYPTO) return toast('Este navegador no permite la demostración de cifrado.', 'warn');
    const key = ui.aes && ui.aes.key ? ui.aes.key : await crypto.subtle.generateKey({name: 'AES-GCM', length: 256}, false, ['encrypt','decrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, te.encode(d.txt || ''));
    ui.aes = {key, plain: d.txt || '', iv: b64(iv), ct: b64(ct), dec: null}; render();
  }
};
document.addEventListener('click', e => {
  if (!e.target.closest('.dd-wrap')) closeMenus();
  const a = e.target.closest('a[href^="#/"]');
  if (a && !a.dataset.act){ e.preventDefault(); closeMenus(); go(a.getAttribute('href')); return; }
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = ACT[el.dataset.act]; if (!fn) return;
  e.preventDefault(); fn(el.dataset, el);
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.switch')) { e.preventDefault(); ACT['trace-toggle'](); } });
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault(); const fn = FORM[f.dataset.form]; if (fn) fn(Object.fromEntries(new FormData(f)), f);
});
document.addEventListener('change', e => { if (e.target.matches('[data-autosubmit]')) e.target.form.requestSubmit(); });
document.addEventListener('input', e => { if (e.target.matches('[data-pol]')) livePolicy(e.target.form); });

function renderMails(){
  document.getElementById('mail-title').textContent = `Bandeja de correo (${S.mails.length})`;
  document.getElementById('mail-list').innerHTML = S.mails.length ? S.mails.map(m => `<div class="mail">
    <div class="h"><span>Para: ${esc(m.para)}</span><span>${fDT(m.fecha)}</span></div>
    <div class="s">${esc(m.asunto)}</div><pre>${esc(m.cuerpo)}</pre>
    ${m.link ? `<button class="btn btn-sm btn-primary" data-act="mail-link" data-l="${esc(m.link)}">${esc(m.linkTxt || 'Abrir enlace')}</button>` : ''}</div>`).join('') : '<p class="muted">Aún no hay correos.</p>';
}
