/* interfaz.js · Mensajes emergentes (toasts), ventanas modales y «Modo revisión» que muestra los códigos CU/HU. */
'use strict';

// ---------- Toasts y modales ----------
function toast(t, k){
  const tone = k === 'bad' ? ['tone-bad','x'] : k === 'warn' ? ['tone-warn','alert'] : k === 'ok' ? ['tone-ok','check'] : ['tone-info','info'];
  const el = document.createElement('div'); el.className = 'toast';
  el.innerHTML = `<span class="ic ${tone[0]}">${I(tone[1])}</span><span>${esc(t)}</span>`;
  document.getElementById('toasts').appendChild(el);
  setTimeout(() => el.remove(), 5200);
}
const modalRoot = document.getElementById('modal-root');
let pendingConfirm = null;
function openModal(title, body){
  modalRoot.innerHTML = `<div class="modal-bg"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt">
    <header><h3 id="mt">${esc(title)}</h3><button class="x" data-act="modal-close" aria-label="Cerrar">${I('x')}</button></header>
    <div class="modal-body">${body}</div></div></div>`;
  const f = modalRoot.querySelector('input,select,textarea'); if (f) f.focus();
}
function closeModal(){ modalRoot.innerHTML = ''; pendingConfirm = null; }
function confirmar(title, html, label, cls, fn){
  openModal(title, `${html}<div class="modal-foot">
    <button class="btn" data-act="modal-close">Cancelar</button>
    <button class="btn ${cls || 'btn-primary'}" data-act="confirm-yes">${esc(label)}</button></div>`);
  pendingConfirm = fn;
}
modalRoot.addEventListener('click', e => { if (e.target.classList.contains('modal-bg')) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closeMenus(); document.getElementById('mail-drawer').classList.remove('open'); } });

// ---------- Modo revisión (muestra los códigos CU/HU en pantalla) ----------
function setTrace(on){
  document.body.classList.toggle('trace', on);
  try { localStorage.setItem('bd-trace', on ? '1' : '0'); } catch (e) {}
}
try { if (localStorage.getItem('bd-trace') === '1') document.body.classList.add('trace'); } catch (e) {}
