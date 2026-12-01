/* seguridad.js · Hash de contraseñas (PBKDF2-SHA256 con sal), comparación segura y política de contraseña segura (CU15). */
'use strict';

// ---------- Criptografía (Web Crypto API del navegador) ----------
const te = new TextEncoder(), td = new TextDecoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const HAS_CRYPTO = !!(window.crypto && crypto.subtle);
async function pbkdf2(pw, saltB64){
  const salt = saltB64 ? fromB64(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  if (!HAS_CRYPTO){ // respaldo SOLO para que el prototipo no se caiga en visores sin Web Crypto
    let h = 7; for (const c of pw + b64(salt)) h = (h*31 + c.charCodeAt(0)) | 0;
    return {salt: b64(salt), hash: 'SIM' + (h >>> 0).toString(16)};
  }
  const key = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name:'PBKDF2', hash:'SHA-256', salt, iterations: CFG.iteraciones}, key, 256);
  return {salt: b64(salt), hash: b64(bits)};
}
function igualSeguro(a, b){ // comparación de tiempo constante
  if (a.length !== b.length) return false;
  let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}
async function verificarClave(pw, u){
  if (!u || !u.hash) { await pbkdf2(pw); return false; } // mismo tiempo de respuesta aunque el usuario no exista
  const r = await pbkdf2(pw, u.salt);
  return igualSeguro(r.hash, u.hash);
}
const randomToken = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2,'0')).join('');

// ---------- Política de contraseña segura (CU15) ----------
const COMUNES = ['password','contrasena','123456','12345678','qwerty','inacap','biblioteca','admin','letmein','111111'];
function politica(pw, u){
  const n = norm(pw);
  const partes = u ? [...norm(u.nombre).split(/\s+/), norm(u.correo).split('@')[0]].filter(p => p.length >= 3) : [];
  return [
    {ok: pw.length >= 10, t: 'Al menos 10 caracteres'},
    {ok: /[A-ZÁÉÍÓÚÑ]/.test(pw), t: 'Al menos una letra mayúscula'},
    {ok: /[a-záéíóúñ]/.test(pw), t: 'Al menos una letra minúscula'},
    {ok: /\d/.test(pw), t: 'Al menos un número'},
    {ok: /[^A-Za-z0-9ÁÉÍÓÚÑáéíóúñ]/.test(pw), t: 'Al menos un símbolo (por ejemplo # ! $ %)'},
    {ok: pw.length > 0 && !partes.some(p => n.includes(p)), t: 'No contiene tu nombre ni tu correo'},
    {ok: pw.length > 0 && !COMUNES.some(c => n.includes(c)), t: 'No es una contraseña común o fácil de adivinar'}
  ];
}
function fuerza(pw, u){
  const r = politica(pw, u); const ok = r.filter(x => x.ok).length;
  let s = ok / r.length; if (pw.length >= 14 && ok === r.length) s = 1;
  const k = s >= 1 ? ['Segura', 'var(--ok)'] : s >= .7 ? ['Aceptable, pero incompleta', '#f59e0b'] : ['Débil', '#ef4444'];
  return {pct: Math.round(s*100), label: k[0], color: k[1]};
}
const ckItem = x => `<li class="${x.ok === true ? 'ok' : x.ok === false ? 'no' : ''}"><span class="ck">${x.ok === false ? I('x') : I('check')}</span><span>${esc(x.t)}</span></li>`;
