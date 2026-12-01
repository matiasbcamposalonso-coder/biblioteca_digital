/* utils.js · Funciones de apoyo: formato de fechas, búsquedas en los datos, insignias de estado y barras de progreso. */
'use strict';

// ---------- Utilidades ----------
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
const pad = n => String(n).padStart(2,'0');
const MESES = ['ene','feb','mar','abr','may','jun','jul','ago','sept','oct','nov','dic'];
const fD = d => { d = new Date(d); return `${pad(d.getDate())}-${pad(d.getMonth()+1)}-${d.getFullYear()}`; };
const fL = d => { d = new Date(d); return `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`; };
const fT = d => { d = new Date(d); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fDT = d => `${fD(d)} ${fT(d)}`;
const day0 = d => { const x = new Date(d); x.setHours(0,0,0,0); return x; };
const addD = (d,n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const diffD = (a,b) => Math.round((day0(b) - day0(a)) / 864e5);
const isoDate = d => { d = new Date(d); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
let seq = 1000; const uid = p => p + (++seq);
const fakeIp = () => `10.20.${1+Math.floor(Math.random()*40)}.${10+Math.floor(Math.random()*200)}`;
const badge = (k,t) => `<span class="badge b-${k}">${esc(t)}</span>`;
const mat = id => S.materials.find(m => m.id === id);
const copy = cod => S.copies.find(c => c.codigo === cod);
const userById = id => S.users.find(u => u.id === id);
const cur = () => S.session ? userById(S.session.userId) : null;
const first = u => u.nombre.split(' ')[0];
const initials = n => n.split(/\s+/).filter(Boolean).slice(0,2).map(w => w[0].toUpperCase()).join('');
const avatar = (u, cls) => `<span class="avatar ${cls || ''}">${esc(initials(u.nombre))}</span>`;
const loansOf = id => S.loans.filter(l => l.userId === id && l.estado === 'VIGENTE');
const isAtrasado = l => l.estado === 'VIGENTE' && diffD(l.fechaVencimiento, new Date()) > 0;
const copiesOf = mid => S.copies.filter(c => c.materialId === mid && c.estado !== 'DE_BAJA');
const dispOf = mid => copiesOf(mid).filter(c => c.estado === 'DISPONIBLE').length;
const colaOf = mid => S.reservas.filter(r => r.materialId === mid && r.estado === 'ACTIVA').sort((a,b) => a.fechaSolicitud - b.fechaSolicitud);
const isLocked = u => u && u.bloqueadoHasta && u.bloqueadoHasta > Date.now();
const matOfLoan = l => mat(copy(l.codigo).materialId);

const COPY_EST = {DISPONIBLE:['ok','Disponible'], PRESTADO:['info','Prestado'], RESERVADO:['warn','Apartado'], EN_REPARACION:['muted','En reparación'], DE_BAJA:['bad','De baja']};
const RES_EST = {ACTIVA:['info','En cola'], DISPONIBLE:['ok','Lista para retirar'], CUMPLIDA:['muted','Retirada'], CANCELADA:['muted','Cancelada'], EXPIRADA:['bad','Expirada']};
const copyBadge = e => badge(...COPY_EST[e]);
const resBadge = e => badge(...RES_EST[e]);
function loanBadge(l){
  const d = diffD(new Date(), l.fechaVencimiento);
  if (d < 0) return badge('bad', `Atrasado ${-d} día(s)`);
  if (d === 0) return badge('warn', 'Vence hoy');
  if (d <= 2) return badge('warn', `Vence en ${d} día(s)`);
  return badge('ok', 'Al día');
}
function loanProgress(l){
  const tot = l.fechaVencimiento - l.fechaPrestamo, el = Date.now() - l.fechaPrestamo;
  const p = Math.max(4, Math.min(100, el / tot * 100)), d = diffD(new Date(), l.fechaVencimiento);
  return `<div class="progress ${d < 0 ? 'bad' : d <= 2 ? 'warn' : ''}"><span style="width:${p}%"></span></div>`;
}
