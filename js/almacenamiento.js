/* almacenamiento.js · Guarda los datos en el navegador (localStorage) para que los cambios se mantengan al recargar la página. */
'use strict';

// Todo el estado del sistema (usuarios, préstamos, reservas, auditoría, correos y sesión)
// se guarda como texto JSON bajo esta clave. Se puede ver con F12 → Application → Local Storage.
const CLAVE_DATOS = 'bd-datos-v1';

// Las fechas se guardan como texto ISO ("2026-12-01T21:47:00.000Z") y se vuelven a convertir en Date al cargar.
let guardadoPausado = false; // se activa al reiniciar, para no volver a guardar mientras la página se recarga

const ES_FECHA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

function guardar(){
  if (guardadoPausado) return;
  try {
    localStorage.setItem(CLAVE_DATOS, JSON.stringify({version: 1, guardado: new Date(), seq, datos: S}));
  } catch (e) { /* navegador sin almacenamiento: el prototipo sigue funcionando en memoria */ }
}

function cargar(){
  try {
    const txt = localStorage.getItem(CLAVE_DATOS);
    if (!txt) return false;
    const g = JSON.parse(txt, (k, v) => (typeof v === 'string' && ES_FECHA.test(v)) ? new Date(v) : v);
    if (!g || g.version !== 1 || !g.datos || !Array.isArray(g.datos.users)) return false;
    Object.assign(S, g.datos);
    seq = g.seq || seq;
    return true;
  } catch (e) {
    return false; // datos dañados: se vuelve a partir con los datos de prueba
  }
}

function borrarDatosGuardados(){
  guardadoPausado = true;
  try { localStorage.removeItem(CLAVE_DATOS); } catch (e) {}
}

// Respaldo: guarda también al cerrar o cambiar de pestaña.
window.addEventListener('pagehide', guardar);
