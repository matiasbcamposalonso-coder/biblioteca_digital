/* bibliotecario.js · Perfil Bibliotecario: panel del mesón, registrar préstamo con verificación de reglas (CU09, CU10), devolución (CU11) y colección (CU13). */
'use strict';

// =====================================================================
//  PERFIL BIBLIOTECARIO
// =====================================================================
function bibInicio(){
  const hoy = new Date(), u = cur();
  const ph_ = S.loans.filter(l => diffD(l.fechaPrestamo, hoy) === 0).length;
  const dv = S.loans.filter(l => l.fechaDevolucion && diffD(l.fechaDevolucion, hoy) === 0).length;
  const sol = S.reservas.filter(r => r.estado === 'DISPONIBLE').sort((a,b) => a.limite - b.limite);
  const atr = S.loans.filter(isAtrasado);
  return pageHead(`Buen turno, ${first(u)}`, `Mesón de atención · Sede ${esc(u.sede)} · Turno ${esc(u.turno)} · ${fL(hoy)}`, []) + `
  <div class="grid g4">
    <div class="card kpi"><div class="ic">${I('out')}</div><div><div class="v">${ph_}</div><div class="l">Préstamos de hoy</div></div></div>
    <div class="card kpi"><div class="ic ok">${I('ret')}</div><div><div class="v">${dv}</div><div class="l">Devoluciones de hoy</div></div></div>
    <div class="card kpi"><div class="ic warn">${I('inbox')}</div><div><div class="v">${sol.length}</div><div class="l">Solicitudes por retirar</div></div></div>
    <div class="card kpi"><div class="ic ${atr.length ? 'bad' : 'ok'}">${I('alert')}</div><div><div class="v">${atr.length}</div><div class="l">Préstamos atrasados</div></div></div>
  </div>
  <div class="tiles" style="margin:18px 0">
    <a class="tile" href="#/bib/prestamo"><span class="ic">${I('out')}</span><span><b>Registrar préstamo</b><small>Identifica al estudiante, escanea el ejemplar y el sistema verifica las reglas.</small></span></a>
    <a class="tile" href="#/bib/devolucion"><span class="ic">${I('ret')}</span><span><b>Registrar devolución</b><small>Recibe un ejemplar; si hay cola, se avisa a la siguiente persona.</small></span></a>
    <a class="tile" href="#/bib/material"><span class="ic">${I('library')}</span><span><b>Gestionar colección</b><small>Agrega materiales, edita fichas y administra ejemplares.</small></span></a>
  </div>
  <div class="grid g2">
    <div class="card"><div class="card-h"><div><h2>Solicitudes por retirar</h2><p>Ordenadas por fecha límite de retiro.</p></div><a class="btn btn-sm" href="#/bib/prestamo">Atender</a></div>
      ${sol.length ? sol.map(r => { const e = userById(r.userId), m = mat(r.materialId); return `<div class="list-row">${cover(m,'sm')}<div class="body"><span class="title">${esc(m.titulo)}</span><div class="meta">${esc(e.nombre)} · ${esc(e.matricula)} · ${esc(r.codigo)}</div></div><div style="text-align:right"><div class="small muted">Retirar antes de</div><b>${fDT(r.limite)}</b></div></div>`; }).join('') : emptyState('inbox','Sin solicitudes pendientes')}
    </div>
    <div class="card"><div class="card-h"><div><h2>Préstamos atrasados</h2><p>Contacta a estas personas para regularizar.</p></div></div>
      ${atr.length ? atr.map(l => { const e = userById(l.userId), m = matOfLoan(l); return `<div class="list-row">${avatar(e)}<div class="body"><span class="title">${esc(e.nombre)}</span><div class="meta">${esc(m.titulo)} · ${esc(l.codigo)} · venció el ${fL(l.fechaVencimiento)}</div></div>${loanBadge(l)}</div>`; }).join('') : emptyState('check','No hay préstamos atrasados')}
    </div>
  </div>`;
}
function verificarPrestamo(estQ, cod){
  const items = []; const q = norm(estQ);
  const e = S.users.find(u => u.rol === 'ESTUDIANTE' && (norm(u.matricula) === q || norm(u.correo) === q));
  items.push({ok: !!e, t: e ? `Estudiante identificado: ${e.nombre} (${e.matricula})` : 'No se encontró un estudiante con esa matrícula o correo'});
  const c = S.copies.find(x => norm(x.codigo) === norm(cod));
  items.push({ok: !!c, t: c ? `Ejemplar ${c.codigo}: «${mat(c.materialId).titulo}»` : 'No existe un ejemplar con ese código'});
  let resId = null;
  if (e){
    items.push({ok: e.activo, t: e.activo ? 'Cuenta del estudiante activa' : 'La cuenta del estudiante está desactivada'});
    const vig = loansOf(e.id), atr = vig.filter(isAtrasado);
    items.push({ok: !atr.length, t: atr.length ? `Tiene ${atr.length} préstamo(s) atrasado(s)` : 'Sin préstamos atrasados'});
    items.push({ok: vig.length < CFG.maxPrestamos, t: `Préstamos vigentes: ${vig.length} de ${CFG.maxPrestamos}`});
  }
  if (c){
    if (c.estado === 'DISPONIBLE') items.push({ok: true, t: 'Ejemplar disponible'});
    else if (c.estado === 'RESERVADO'){
      const r = S.reservas.find(r => r.estado === 'DISPONIBLE' && r.codigo === c.codigo);
      const mine = r && e && r.userId === e.id; if (mine) resId = r.id;
      items.push({ok: !!mine, t: mine ? 'Ejemplar apartado para este estudiante: la solicitud quedará como retirada' : 'El ejemplar está apartado para otra persona'});
    }
    else if (c.estado === 'PRESTADO') items.push({ok: false, t: 'El ejemplar está prestado: sugiera al estudiante reservar el material'});
    else items.push({ok: false, t: `Ejemplar no prestable (${COPY_EST[c.estado][1]})`});
    if (e && loansOf(e.id).some(l => copy(l.codigo).materialId === c.materialId)) items.push({ok: false, t: 'El estudiante ya tiene un ejemplar de este material'});
  }
  return {ok: items.every(i => i.ok), items, estId: e && e.id, cod: c && c.codigo, resId, venc: addD(day0(new Date()), CFG.diasPrestamo)};
}
function bibPrestamo(){
  const P = ui.pres, sol = S.reservas.filter(r => r.estado === 'DISPONIBLE').sort((a,b) => a.limite - b.limite);
  const est = S.users.filter(u => u.rol === 'ESTUDIANTE');
  let res = '';
  if (P.recibo){
    const l = S.loans.find(x => x.id === P.recibo), e = userById(l.userId), m = matOfLoan(l);
    res = `<div class="ticket" role="status"><div class="th"><span class="ic">${I('check')}</span><div><b>Préstamo registrado</b><div class="small muted">Comprobante enviado al correo del estudiante</div></div></div>
      <div style="display:flex;gap:16px;padding:16px 20px 0">${cover(m,'sm')}<div><b>${esc(m.titulo)}</b><div class="small muted">${esc(m.autor)}</div></div></div>
      <dl><dt>Ejemplar</dt><dd class="mono">${esc(l.codigo)}</dd><dt>Estudiante</dt><dd>${esc(e.nombre)} · ${esc(e.matricula)}</dd><dt>Registrado por</dt><dd>${esc(cur().nombre)}</dd><dt>Fecha</dt><dd>${fDT(l.fechaPrestamo)}</dd><dt>Devolver antes del</dt><dd style="color:var(--accent)">${fL(l.fechaVencimiento)}</dd></dl>
      <div style="padding:0 20px 18px"><button class="btn btn-primary" data-act="bib-nuevo">${I('plus')} Registrar otro préstamo</button></div></div>`;
  } else if (P.check){
    const ok = P.check.ok;
    res = `<div class="card"><div class="verify-h"><span class="ic ${ok ? 'tone-ok' : 'tone-bad'}">${I(ok ? 'check' : 'x')}</span><div><b>${ok ? 'Se puede registrar el préstamo' : 'No se puede registrar el préstamo'}</b><div class="small muted">Verificación de disponibilidad y reglas<span class="tr"> (CU10)</span></div></div></div>
      <div class="card-b"><ul class="checklist">${P.check.items.map(ckItem).join('')}</ul>
      ${ok ? `<div class="alert alert-info">${I('calendar')}<span>Fecha de devolución: <b>${fL(P.check.venc)}</b> (${CFG.diasPrestamo} días).</span></div><button class="btn btn-primary btn-lg btn-block" data-act="bib-confirmar">Confirmar préstamo</button>` : `<div class="alert alert-error">${I('alert')}<span>Revisa los puntos marcados en rojo antes de continuar.</span></div>`}</div></div>`;
  }
  return pageHead('Registrar préstamo', 'Identifica al estudiante y el ejemplar. El sistema verifica las reglas antes de registrar.', ['CU09','CU10','HU05']) + `
  <div class="card" style="margin-bottom:16px"><div class="card-h"><div><h2>Solicitudes por retirar</h2><p>Estudiantes que solicitaron un libro en línea y vienen a retirarlo.</p></div>${badge(sol.length ? 'warn' : 'ok', `${sol.length} pendiente(s)`)}</div>
  ${sol.length ? `<div class="tbl-wrap"><table><thead><tr><th>Estudiante</th><th>Material</th><th>Ejemplar apartado</th><th>Retirar antes de</th><th></th></tr></thead><tbody>
  ${sol.map(r => { const e = userById(r.userId), m = mat(r.materialId); const h = (r.limite - Date.now())/3600e3;
    return `<tr><td><div class="row" style="flex-wrap:nowrap">${avatar(e)}<div><b>${esc(e.nombre)}</b><span class="sub">${esc(e.matricula)}</span></div></div></td><td>${esc(m.titulo)}</td><td class="mono">${esc(r.codigo)}</td><td>${fDT(r.limite)} ${h < 12 ? badge('warn','Pronto vence') : ''}</td>
    <td style="text-align:right"><button class="btn btn-sm btn-primary" data-act="bib-cargar" data-id="${r.id}">Validar y entregar</button></td></tr>`; }).join('')}</tbody></table></div>` : emptyState('inbox','No hay solicitudes pendientes de retiro')}
  </div>
  <div class="grid g2" style="align-items:start">
    <div class="card"><div class="card-h"><div><h2>Nuevo préstamo</h2><p>Puedes escribir o escanear los datos.</p></div></div><div class="card-b">
      <form data-form="bib-verificar" novalidate>
        <div class="step"><span class="n">1</span> Estudiante</div>
        <label class="sr" for="f-est">Matrícula o correo</label>
        <div class="field" style="margin-bottom:14px">${I('user')}<input id="f-est" name="est" list="dl-est" value="${esc(P.est)}" required placeholder="Matrícula (ej.: 2024-1187) o correo"></div>
        <div class="step"><span class="n">2</span> Ejemplar</div>
        <label class="sr" for="f-cod">Código del ejemplar</label>
        <div class="scan" style="margin-bottom:16px">${I('scan')}<input id="f-cod" name="cod" list="dl-cod" value="${esc(P.cod)}" required placeholder="INV-0000"></div>
        <datalist id="dl-est">${est.map(u => `<option value="${esc(u.matricula)}">${esc(u.nombre)}</option>`).join('')}</datalist>
        <datalist id="dl-cod">${S.copies.filter(c => c.estado !== 'DE_BAJA').map(c => `<option value="${esc(c.codigo)}">${esc(mat(c.materialId).titulo)} · ${COPY_EST[c.estado][1]}</option>`).join('')}</datalist>
        <button class="btn btn-primary btn-block btn-lg" type="submit">${I('shield')} Verificar disponibilidad y reglas</button>
      </form>
      <ul class="policy" style="margin-top:16px"><li>${I('check')} Estudiante activo y sin atrasos</li><li>${I('check')} Máximo ${CFG.maxPrestamos} préstamos simultáneos</li><li>${I('check')} Ejemplar disponible o apartado para el estudiante</li><li>${I('check')} Plazo de ${CFG.diasPrestamo} días</li></ul>
    </div></div>
    <div>${res || `<div class="card">${emptyState('scan','Esperando datos','Completa el estudiante y el ejemplar, y presiona «Verificar».')}</div>`}</div>
  </div>`;
}
function bibDevolucion(){
  const D = ui.dev, vig = S.loans.filter(l => l.estado === 'VIGENTE').sort((a,b) => a.fechaVencimiento - b.fechaVencimiento);
  const l = D.cod ? S.loans.find(x => x.estado === 'VIGENTE' && norm(x.codigo) === norm(D.cod)) : null;
  let panel = '';
  if (D.res) panel = `<div class="ticket" role="status"><div class="th"><span class="ic">${I('check')}</span><div><b>Devolución registrada</b><div class="small muted">${fDT(new Date())}</div></div></div><div class="card-b"><p>${esc(D.res)}</p><button class="btn btn-primary" data-act="bib-dev-nueva">${I('ret')} Registrar otra devolución</button></div></div>`;
  else if (D.cod && !l) panel = `<div class="card"><div class="card-b"><div class="alert alert-error" style="margin:0">${I('alert')}<span>No hay un préstamo vigente para el ejemplar «${esc(D.cod)}».</span></div></div></div>`;
  else if (l){
    const e = userById(l.userId), m = matOfLoan(l), cola = colaOf(m.id);
    panel = `<div class="card"><div class="card-h"><h2>Préstamo encontrado</h2>${loanBadge(l)}</div><div class="card-b">
      <div style="display:flex;gap:16px;margin-bottom:14px">${cover(m,'md')}<div><div class="small muted">${esc(m.categoria)}</div><b style="font-size:1.05rem">${esc(m.titulo)}</b><div class="small muted">${esc(m.autor)}</div><div class="mono" style="margin-top:6px">${esc(l.codigo)}</div></div></div>
      <div class="meta-grid" style="grid-template-columns:1fr 1fr">
        <div><small>Estudiante</small><span>${esc(e.nombre)}</span></div><div><small>Matrícula</small><span>${esc(e.matricula)}</span></div>
        <div><small>Prestado</small><span>${fL(l.fechaPrestamo)}</span></div><div><small>Vencimiento</small><span>${fL(l.fechaVencimiento)}</span></div></div>
      <div class="alert ${cola.length ? 'alert-info' : 'alert-ok'}" style="margin:14px 0">${I(cola.length ? 'bell' : 'check')}<span>${cola.length ? `Hay ${cola.length} reserva(s) en cola: el ejemplar quedará apartado y se avisará a ${esc(userById(cola[0].userId).nombre)} por correo<span class="tr"> (CU12)</span>.` : 'No hay reservas en cola: el ejemplar quedará disponible en el catálogo.'}</span></div>
      <button class="btn btn-primary btn-lg btn-block" data-act="bib-devolver" data-id="${l.id}">Confirmar devolución</button></div></div>`;
  }
  return pageHead('Registrar devolución', 'Escanea o escribe el código del ejemplar devuelto. Si hay una reserva en cola, el sistema avisa automáticamente a la siguiente persona.', ['CU11','CU12','HU06','HU10']) + `
  <div class="grid g2" style="align-items:start">
    <div class="card"><div class="card-h"><div><h2>Ejemplar devuelto</h2><p>El código está en la etiqueta del lomo.</p></div></div><div class="card-b">
      <form data-form="bib-dev-buscar" novalidate>
        <label class="sr" for="f-dev">Código del ejemplar</label>
        <div class="scan" style="margin-bottom:12px">${I('scan')}<input id="f-dev" name="cod" list="dl-vig" value="${esc(D.cod)}" required placeholder="INV-0000"></div>
        <datalist id="dl-vig">${vig.map(x => `<option value="${esc(x.codigo)}">${esc(matOfLoan(x).titulo)}</option>`).join('')}</datalist>
        <button class="btn btn-primary btn-block" type="submit">${I('search')} Buscar préstamo</button></form></div></div>
    <div>${panel || `<div class="card">${emptyState('scan','Esperando el código del ejemplar')}</div>`}</div>
  </div>
  <div class="card" style="margin-top:16px"><div class="card-h"><div><h2>Préstamos vigentes</h2><p>${vig.length} ejemplar(es) fuera de la biblioteca</p></div></div><div class="tbl-wrap"><table><thead><tr><th>Material</th><th>Ejemplar</th><th>Estudiante</th><th>Vence</th><th>Estado</th><th></th></tr></thead><tbody>
  ${vig.map(x => { const m = matOfLoan(x); return `<tr><td><div class="row" style="flex-wrap:nowrap">${cover(m,'xs')}<b>${esc(m.titulo)}</b></div></td><td class="mono">${esc(x.codigo)}</td><td>${esc(userById(x.userId).nombre)}</td><td>${fL(x.fechaVencimiento)}</td><td>${loanBadge(x)}</td>
    <td style="text-align:right"><button class="btn btn-sm" data-act="bib-dev-cargar" data-cod="${esc(x.codigo)}">${I('ret')} Devolver</button></td></tr>`; }).join('')}</tbody></table></div></div>`;
}
function bibMaterial(){
  const q = norm(ui.mat.q);
  const list = S.materials.filter(m => !q || norm(`${m.titulo} ${m.autor} ${m.categoria} ${m.isbn}`).includes(q));
  return pageHead('Colección', 'Alta, edición y baja de materiales y de sus ejemplares. Los cambios se ven de inmediato en el catálogo.', ['CU13','HU04'], `<button class="btn btn-primary" data-act="mat-nuevo">${I('plus')} Nuevo material</button>`) + `
  <div class="card"><div class="card-h"><form data-form="mat-buscar" class="field tight" style="flex:1;max-width:460px">${I('search')}<input name="q" value="${esc(ui.mat.q)}" placeholder="Buscar por título, autor, categoría o ISBN" aria-label="Buscar material" style="margin:0"></form><span class="small muted">${list.length} material(es) · ${S.copies.filter(c => c.estado !== 'DE_BAJA').length} ejemplares</span></div>
  <div class="tbl-wrap"><table><thead><tr><th>Material</th><th>Autor</th><th>Categoría</th><th>Año</th><th>Disponibilidad</th><th></th></tr></thead><tbody>
  ${list.map(m => { const cs = copiesOf(m.id), d = dispOf(m.id); return `<tr><td><div class="row" style="flex-wrap:nowrap">${cover(m,'xs')}<div><b>${esc(m.titulo)}</b><span class="sub">ISBN ${esc(m.isbn)} · ${esc(m.formato)}</span></div></div></td><td>${esc(m.autor)}</td><td>${esc(m.categoria)}</td><td>${m.anio}</td>
    <td>${badge(d ? 'ok' : 'warn', `${d} de ${cs.length} disponibles`)}</td>
    <td style="text-align:right;white-space:nowrap"><button class="btn btn-sm" data-act="mat-copias" data-id="${m.id}">${I('layers')} Ejemplares</button> <button class="btn btn-sm btn-ghost" data-act="mat-editar" data-id="${m.id}">${I('edit')} Editar</button></td></tr>`; }).join('') || `<tr><td colspan="6">${emptyState('search','Sin resultados')}</td></tr>`}
  </tbody></table></div></div>`;
}
function formMaterial(m){
  m = m || {titulo:'', autor:'', isbn:'', categoria:'', anio:'', formato:'Impreso', desc:''};
  const cats = [...new Set(S.materials.map(x => x.categoria))].sort();
  return `<form data-form="mat-guardar" data-id="${m.id || ''}" novalidate><div class="fields">
    <label style="grid-column:1/-1">Título *<input name="titulo" value="${esc(m.titulo)}" required maxlength="160"></label>
    <label>Autor *<input name="autor" value="${esc(m.autor)}" required maxlength="120"></label>
    <label>ISBN *<input name="isbn" value="${esc(m.isbn)}" required placeholder="978-…"></label>
    <label>Categoría *<input name="categoria" list="dl-cat" value="${esc(m.categoria)}" required></label>
    <label>Año *<input name="anio" type="number" min="1450" max="${new Date().getFullYear()}" value="${esc(m.anio)}" required></label>
    <label>Formato<select name="formato">${['Impreso','Digital (licencia)'].map(f => `<option ${f === m.formato ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
    ${m.id ? '' : '<label>N.º de ejemplares *<input name="n" type="number" min="1" max="50" value="1" required></label>'}
    <label style="grid-column:1/-1">Descripción<textarea name="desc" maxlength="400">${esc(m.desc || '')}</textarea></label>
  </div><datalist id="dl-cat">${cats.map(c => `<option>${esc(c)}</option>`).join('')}</datalist>
  <div class="modal-foot"><button type="button" class="btn" data-act="modal-close">Cancelar</button><button class="btn btn-primary" type="submit">Guardar</button></div></form>`;
}
function modalCopias(mid){
  const m = mat(mid), cs = S.copies.filter(c => c.materialId === mid);
  openModal(`Ejemplares · ${m.titulo}`, `<div class="row" style="margin-bottom:14px;flex-wrap:nowrap">${cover(m,'sm')}<div><b>${esc(m.titulo)}</b><div class="small muted">${esc(m.autor)} · ${cs.filter(c => c.estado !== 'DE_BAJA').length} ejemplar(es) activos</div></div></div>
  <div class="card"><div class="tbl-wrap"><table><thead><tr><th>Código</th><th>Ubicación</th><th>Estado</th><th></th></tr></thead><tbody>
  ${cs.map(c => `<tr><td class="mono">${esc(c.codigo)}</td><td>${esc(c.ubicacion)}</td><td>${copyBadge(c.estado)}</td><td style="text-align:right;white-space:nowrap">
    ${c.estado === 'DISPONIBLE' ? `<button class="btn btn-sm btn-ghost" data-act="cp-estado" data-cod="${c.codigo}" data-e="EN_REPARACION">A reparación</button>` : ''}
    ${c.estado === 'EN_REPARACION' ? `<button class="btn btn-sm btn-ghost" data-act="cp-estado" data-cod="${c.codigo}" data-e="DISPONIBLE">Marcar disponible</button>` : ''}
    ${c.estado !== 'DE_BAJA' ? `<button class="btn btn-sm btn-danger" data-act="cp-baja" data-cod="${c.codigo}">Dar de baja</button>` : ''}</td></tr>`).join('')}
  </tbody></table></div></div>
  <p class="small muted" style="margin-top:10px">Un ejemplar prestado o apartado no se puede dar de baja.</p>
  <div class="modal-foot"><button class="btn" data-act="modal-close">Cerrar</button><button class="btn btn-primary" data-act="cp-agregar" data-id="${mid}">${I('plus')} Agregar ejemplar</button></div>`);
}
