/* estudiante.js · Perfil Estudiante: inicio, catálogo con búsqueda avanzada (CU04, CU05), ficha del material (CU06) y mis préstamos y reservas (CU07, CU08). */
'use strict';

// =====================================================================
//  PERFIL ESTUDIANTE
// =====================================================================
function estInicio(){
  const u = cur(), vig = loansOf(u.id).sort((a,b) => a.fechaVencimiento - b.fechaVencimiento);
  const res = S.reservas.filter(r => r.userId === u.id && ['ACTIVA','DISPONIBLE'].includes(r.estado));
  const prox = vig[0], nts = notifs(u);
  const cats = [...new Set(S.materials.map(m => m.categoria))].slice(0, 6);
  const nuevos = S.materials.slice().sort((a,b) => b.anio - a.anio || a.titulo.localeCompare(b.titulo)).slice(0, 6);
  const hero = ['M04','M11','M02'].map(mat).filter(Boolean);
  return `
  <section class="card hero">
    <div>
      <p class="eyebrow">Biblioteca Digital INACAP</p>
      <h1>Hola, ${esc(first(u))}. ¿Qué necesitas leer hoy?</h1>
      <p>${esc(u.carrera)} · Matrícula ${esc(u.matricula)} · ${S.materials.length} títulos y ${S.copies.filter(c => c.estado !== 'DE_BAJA').length} ejemplares en el catálogo.</p>
      <form data-form="quick-search" class="hero-search" role="search">${I('search')}<input name="q" placeholder="Busca por título, autor o tema" aria-label="Buscar en el catálogo"><button class="btn btn-primary btn-lg">Buscar</button></form>
      <div class="chips"><span>Temas:</span>${cats.map(c => `<button type="button" class="chip" data-act="cat-chip" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="tags"><span class="tag">CU04</span><span class="tag">HU02</span><span class="tag">HU07</span><span class="tag">HU10</span></div>
    </div>
    <div class="hero-art">${hero.map((m, i) => `<div style="position:absolute;bottom:${i === 1 ? 14 : 0}px;left:${i*78}px;transform:rotate(${[-6,2,8][i]}deg)">${cover(m,'lg')}</div>`).join('')}</div>
  </section>
  <div class="grid g3" style="margin:18px 0">
    <div class="card kpi"><div class="ic">${I('book')}</div><div><div class="v">${vig.length} <small>de ${CFG.maxPrestamos}</small></div><div class="l">Préstamos vigentes</div></div></div>
    <div class="card kpi"><div class="ic ${prox && diffD(new Date(), prox.fechaVencimiento) <= 2 ? 'warn' : ''}">${I('calendar')}</div><div><div class="v">${prox ? fL(prox.fechaVencimiento) : '—'}</div><div class="l">Próximo vencimiento</div></div></div>
    <div class="card kpi"><div class="ic">${I('clock')}</div><div><div class="v">${res.length}</div><div class="l">Solicitudes y reservas activas</div></div></div>
  </div>
  <div class="grid g-7-5">
    <div class="card"><div class="card-h"><div><h2>Mis préstamos</h2><p>Devuelve a tiempo para seguir pidiendo libros.</p></div><a class="btn btn-sm" href="#/est/mis-prestamos">Ver todo</a></div>
      ${vig.length ? vig.map(l => { const m = matOfLoan(l); return `<div class="list-row">${cover(m,'sm')}<div class="body"><a class="title" href="#/est/material/${m.id}">${esc(m.titulo)}</a><div class="meta">Vence el ${fL(l.fechaVencimiento)} · ejemplar ${esc(l.codigo)}</div>${loanProgress(l)}</div>${loanBadge(l)}</div>`; }).join('') : emptyState('book','Aún no tienes préstamos','Busca un libro y solicítalo en línea.')}
    </div>
    <div class="card"><div class="card-h"><div><h2>Avisos</h2><p>Vencimientos y reservas listas para retirar.</p></div></div>
      ${nts.length ? nts.map(n => `<div class="notice"><span class="ic tone-${n.tone}">${I(n.icon)}</span><span>${esc(n.t)}</span></div>`).join('') : emptyState('bell','Todo al día','No tienes avisos pendientes.')}
    </div>
  </div>
  <div class="card" style="margin-top:16px"><div class="card-h"><div><h2>Novedades del catálogo</h2><p>Los títulos más recientes de la colección.</p></div><a class="btn btn-sm" href="#/est/catalogo">Explorar catálogo</a></div>
    <div class="shelf">${nuevos.map(m => `<a href="#/est/material/${m.id}">${cover(m,'md')}<div class="t">${esc(m.titulo)}</div><div class="a">${esc(m.autor)}</div></a>`).join('')}</div>
  </div>`;
}
function filtrarCatalogo(){
  const f = ui.cat, q = norm(f.q);
  const list = S.materials.filter(m => {
    if (q && !norm(`${m.titulo} ${m.autor} ${m.categoria} ${m.isbn}`).includes(q)) return false;
    if (f.cat && m.categoria !== f.cat) return false;
    if (f.autor && m.autor !== f.autor) return false;
    if (f.desde && m.anio < +f.desde) return false;
    if (f.hasta && m.anio > +f.hasta) return false;
    if (f.disp && dispOf(m.id) === 0) return false;
    return copiesOf(m.id).length > 0;
  });
  if (f.orden === 'titulo') list.sort((a,b) => a.titulo.localeCompare(b.titulo));
  if (f.orden === 'anio') list.sort((a,b) => b.anio - a.anio);
  if (f.orden === 'disp') list.sort((a,b) => dispOf(b.id) - dispOf(a.id));
  return list;
}
function estCatalogo(){
  const f = ui.cat, cats = [...new Set(S.materials.map(m => m.categoria))].sort(), autores = [...new Set(S.materials.map(m => m.autor))].sort();
  const t0 = performance.now(); const res = filtrarCatalogo(); const ms = Math.max(1, Math.round(performance.now() - t0));
  const applied = [f.cat && ['cat', f.cat], f.autor && ['autor', f.autor], f.desde && ['desde', 'Desde ' + f.desde], f.hasta && ['hasta', 'Hasta ' + f.hasta], f.disp && ['disp', 'Solo disponibles']].filter(Boolean);
  return pageHead('Catálogo', 'Busca por título, autor, categoría o ISBN y afina los resultados con la búsqueda avanzada.', ['CU04','CU05','HU02','HU11']) + `
  <form data-form="cat-search" class="cat-layout" novalidate>
    <aside class="card facets">
      <div class="card-h"><h2 style="display:flex;gap:8px;align-items:center;white-space:nowrap">${I('filter')} Búsqueda avanzada</h2><button type="button" class="link" data-act="cat-clear">Limpiar</button></div>
      <div class="card-b">
        <label>Categoría<select name="cat" data-autosubmit><option value="">Todas las categorías</option>${cats.map(c => `<option ${c === f.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
        <label>Autor<select name="autor" data-autosubmit><option value="">Todos los autores</option>${autores.map(a => `<option ${a === f.autor ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></label>
        <div class="grid g2" style="gap:10px"><label>Año desde<input name="desde" type="number" min="1900" max="2100" value="${esc(f.desde)}" placeholder="1990"></label><label>Hasta<input name="hasta" type="number" min="1900" max="2100" value="${esc(f.hasta)}" placeholder="2026"></label></div>
        <label class="check"><input type="checkbox" name="disp" data-autosubmit ${f.disp ? 'checked' : ''}> Solo con ejemplares disponibles</label>
        <button class="btn btn-block" type="submit">Aplicar filtros</button>
      </div>
    </aside>
    <section>
      <div class="card searchbar">${I('search')}<input name="q" value="${esc(f.q)}" placeholder="Ej.: ingeniería de software, Fowler, redes…" aria-label="Texto de búsqueda"><button class="btn btn-primary" type="submit">Buscar</button></div>
      <div class="results-h"><span><b style="color:var(--ink)">${res.length}</b> resultado(s)${f.q ? ` para «${esc(f.q)}»` : ''} · ${ms} ms</span>
        <label class="small" style="margin:0;font-weight:500">Ordenar por<select name="orden" data-autosubmit>${[['rel','Relevancia'],['titulo','Título (A-Z)'],['anio','Más recientes'],['disp','Disponibilidad']].map(([v,l]) => `<option value="${v}" ${f.orden === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      ${applied.length ? `<div class="applied">${applied.map(([k, l]) => `<button type="button" class="chip on" data-act="cat-unset" data-k="${k}">${esc(l)} ${I('x')}</button>`).join('')}</div>` : ''}
      ${res.length ? res.map(m => {
        const d = dispOf(m.id), tot = copiesOf(m.id).length, cola = colaOf(m.id).length;
        return `<a class="result" href="#/est/material/${m.id}">${cover(m,'md')}<div class="rb">
          <div class="eyebrow">${esc(m.categoria)}</div><div class="rt">${esc(m.titulo)}</div>
          <div class="rm">${esc(m.autor)} · ${m.anio} · ${esc(m.formato)}</div>
          <div class="rd">${esc(m.desc || 'Sin descripción.')}</div>
          <div class="row">${d ? badge('ok', `${d} de ${tot} disponible(s)`) : badge('warn', `Sin ejemplares disponibles${cola ? ` · ${cola} en cola` : ''}`)}<span class="small muted" style="display:inline-flex;gap:4px;align-items:center">${I('pin')} ${esc(copiesOf(m.id)[0].ubicacion)}</span></div>
        </div><span class="go">${I('chev')}</span></a>`;
      }).join('') : `<div class="card">${emptyState('search','No encontramos materiales con esos criterios','Prueba con otras palabras o quita algunos filtros.')}</div>`}
    </section>
  </form>`;
}
function estadoAlumno(u){
  const vig = loansOf(u.id), atr = vig.filter(isAtrasado);
  if (atr.length) return {ok:false, t:`Tienes ${atr.length} préstamo(s) atrasado(s). Devuélvelos para poder solicitar o reservar.`};
  if (vig.length >= CFG.maxPrestamos) return {ok:false, t:`Ya tienes ${CFG.maxPrestamos} préstamos vigentes, que es el máximo permitido.`};
  return {ok:true};
}
function estMaterial(p){
  const m = mat(p[2]); if (!m) return pgNoExiste();
  const u = cur(), cs = copiesOf(m.id), d = dispOf(m.id), cola = colaOf(m.id);
  const miRes = S.reservas.find(r => r.userId === u.id && r.materialId === m.id && ['ACTIVA','DISPONIBLE'].includes(r.estado));
  const miPres = loansOf(u.id).find(l => copy(l.codigo).materialId === m.id);
  const e = estadoAlumno(u);
  let accion;
  if (miPres) accion = `<div class="alert alert-info">${I('book')}<span>Ya tienes este libro en préstamo. Vence el ${fL(miPres.fechaVencimiento)}.</span></div>`;
  else if (miRes) accion = `<div class="alert alert-ok">${I('check')}<span>${miRes.estado === 'DISPONIBLE' ? `Tu ejemplar ${esc(miRes.codigo)} está apartado. Retíralo en el mesón antes del ${fDT(miRes.limite)}.` : `Estás en la cola de reserva, posición ${cola.findIndex(r => r.id === miRes.id) + 1}. Te avisaremos por correo cuando esté disponible.`}</span></div><a class="btn btn-block" href="#/est/mis-prestamos">Ver mis préstamos y reservas</a>`;
  else if (!e.ok) accion = `<div class="alert alert-warn">${I('alert')}<span>${esc(e.t)}</span></div><button class="btn btn-primary btn-lg btn-block" disabled>${d ? 'Solicitar préstamo' : 'Reservar'}</button>`;
  else if (d) accion = `<button class="btn btn-primary btn-lg btn-block" data-act="est-solicitar" data-id="${m.id}">${I('book')} Solicitar préstamo</button><p class="small muted" style="margin:10px 0 0">Lo apartamos a tu nombre por ${CFG.horasRetiro} horas para que lo retires en el mesón.</p>`;
  else accion = `<button class="btn btn-primary btn-lg btn-block" data-act="est-reservar" data-id="${m.id}">${I('clock')} Reservar · posición ${cola.length + 1}</button><p class="small muted" style="margin:10px 0 0">Te avisaremos por correo cuando se devuelva un ejemplar.</p>`;
  const ubic = [...new Set(cs.map(c => c.ubicacion))].join(', ');
  return `<a class="back" href="#/est/catalogo">${I('left')} Volver al catálogo</a>
  <div class="detail">
    <div>${cover(m,'xl')}</div>
    <div>
      <div class="eyebrow">${esc(m.categoria)}</div>
      <h1>${esc(m.titulo)}</h1>
      <div class="by">${esc(m.autor)} · ${m.anio}</div>
      <div class="tags"><span class="tag">CU04</span><span class="tag">CU06</span><span class="tag">HU08</span></div>
      <p class="desc">${esc(m.desc || 'Sin descripción.')}</p>
      <div class="meta-grid">
        <div><small>Formato</small><span>${esc(m.formato)}</span></div>
        <div><small>Año</small><span>${m.anio}</span></div>
        <div><small>ISBN</small><span>${esc(m.isbn)}</span></div>
        <div><small>Categoría</small><span>${esc(m.categoria)}</span></div>
        <div><small>Ejemplares</small><span>${cs.length}</span></div>
        <div><small>Ubicación</small><span>${esc(ubic)}</span></div>
      </div>
      <div class="card" style="margin-top:18px"><div class="card-h"><h2>Ejemplares</h2></div><div class="tbl-wrap"><table><thead><tr><th>Código</th><th>Ubicación</th><th>Estado</th></tr></thead><tbody>
      ${cs.map(c => `<tr><td class="mono">${esc(c.codigo)}</td><td>${esc(c.ubicacion)}</td><td>${copyBadge(c.estado)}</td></tr>`).join('')}</tbody></table></div></div>
    </div>
    <aside class="card avail"><div class="card-b">
      <div class="state"><span class="ic ${d ? 'tone-ok' : 'tone-warn'}">${I(d ? 'check' : 'clock')}</span><div><b>${d ? 'Disponible' : 'Sin ejemplares disponibles'}</b><span class="small muted">${d} de ${cs.length} ejemplar(es) · ${cola.length} en cola</span></div></div>
      <div class="divider"></div>
      ${accion}
      <div class="divider"></div>
      <ul class="policy">
        <li>${I('calendar')} Préstamo por ${CFG.diasPrestamo} días</li>
        <li>${I('clock')} Retiro en el mesón dentro de ${CFG.horasRetiro} horas</li>
        <li>${I('book')} Máximo ${CFG.maxPrestamos} préstamos al mismo tiempo</li>
        <li>${I('bell')} Aviso por correo 2 días antes del vencimiento</li>
      </ul>
    </div></aside>
  </div>`;
}
function estMis(){
  const u = cur(), vig = loansOf(u.id).sort((a,b) => a.fechaVencimiento - b.fechaVencimiento);
  const res = S.reservas.filter(r => r.userId === u.id).sort((a,b) => b.fechaSolicitud - a.fechaSolicitud);
  return pageHead('Mis préstamos y reservas', 'Solo tú ves esta información. Los préstamos próximos a vencer aparecen destacados.', ['CU07','CU08','HU07','HU09']) + `
  <div class="stack">
  <div class="card"><div class="card-h"><div><h2>Préstamos vigentes</h2><p>${vig.length} de ${CFG.maxPrestamos} préstamos permitidos</p></div></div>
    ${vig.length ? vig.map(l => { const m = matOfLoan(l); return `<div class="list-row">${cover(m,'sm')}<div class="body"><a class="title" href="#/est/material/${m.id}">${esc(m.titulo)}</a><div class="meta">${esc(m.autor)} · ejemplar ${esc(l.codigo)} · prestado el ${fL(l.fechaPrestamo)}</div>${loanProgress(l)}</div><div style="text-align:right"><div class="small muted">Vence</div><b>${fL(l.fechaVencimiento)}</b><div style="margin-top:4px">${loanBadge(l)}</div></div></div>`; }).join('') : emptyState('book','No tienes préstamos vigentes','Busca un libro en el catálogo para solicitarlo.')}
  </div>
  <div class="card"><div class="card-h"><div><h2>Solicitudes y reservas</h2><p>Puedes cancelar las que ya no necesites; el turno pasa a la siguiente persona.</p></div></div>
    ${res.length ? res.map(r => {
      const m = mat(r.materialId);
      const det = r.estado === 'ACTIVA' ? `Posición ${colaOf(r.materialId).findIndex(x => x.id === r.id) + 1} en la cola` : r.estado === 'DISPONIBLE' ? `Retirar antes del ${fDT(r.limite)} · ejemplar ${esc(r.codigo)}` : `Solicitada el ${fL(r.fechaSolicitud)}`;
      const can = ['ACTIVA','DISPONIBLE'].includes(r.estado) ? `<button class="btn btn-sm btn-danger" data-act="est-cancelar" data-id="${r.id}">Cancelar</button>` : '';
      return `<div class="list-row">${cover(m,'sm')}<div class="body"><a class="title" href="#/est/material/${m.id}">${esc(m.titulo)}</a><div class="meta">${det}</div></div>${resBadge(r.estado)}${can}</div>`;
    }).join('') : emptyState('clock','No tienes solicitudes ni reservas','Cuando un libro no esté disponible, podrás reservarlo desde su ficha.')}
  </div></div>`;
}
