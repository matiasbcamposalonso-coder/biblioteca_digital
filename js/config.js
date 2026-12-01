/* config.js · Parámetros del negocio (supuestos S1, S2 y seguridad), perfiles y estado de la aplicación en memoria. */
'use strict';

/* =====================================================================
   Biblioteca Digital INACAP · Prototipo de alta fidelidad (Evaluación 4)
   Todo funciona en el navegador con datos ficticios en memoria.
   Al recargar la página los datos vuelven a su estado inicial.
   ===================================================================== */

// ---------- Parámetros del negocio (supuestos S1, S2 y seguridad) ----------
const CFG = {
  maxIntentos: 5,          // HU01: bloqueo tras 5 intentos fallidos (CU03)
  bloqueoMin: 15,          // minutos de bloqueo temporal
  sesionMin: 15,           // cierre de sesión por inactividad
  diasPrestamo: 7,         // S1: plazo de préstamo
  maxPrestamos: 3,         // S1: préstamos simultáneos
  horasRetiro: 48,         // S2: tiempo para retirar un ejemplar apartado
  iteraciones: 100000,     // PBKDF2-SHA256
  tokenHoras: 24           // vigencia del enlace de recuperación/activación
};
const ROLES = {
  ESTUDIANTE:    {base:'est', nombre:'Estudiante'},
  BIBLIOTECARIO: {base:'bib', nombre:'Bibliotecario'},
  ADMINISTRADOR: {base:'adm', nombre:'Administrador'}
};

// ---------- Estado en memoria ----------
const S = {users:[], materials:[], copies:[], loans:[], reservas:[], audit:[], mails:[], tokens:{}, session:null, intentosDesconocidos:{}};
const ui = {
  flash:null,
  login:{correo:'', msg:null},
  recup:{enviado:false},
  cat:{q:'', cat:'', autor:'', desde:'', hasta:'', disp:false, orden:'rel'},
  pres:{est:'', cod:'', check:null, recibo:null},
  dev:{cod:'', res:null},
  mat:{q:''},
  usr:{q:'', rol:''},
  rep:{desde:'', hasta:''},
  aud:{tipo:'', q:''},
  segTab:'auditoria',
  aes:null
};
