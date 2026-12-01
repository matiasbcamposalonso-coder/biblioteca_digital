/* rutas.js · Tabla de rutas: qué función dibuja cada pantalla de cada perfil. */
'use strict';

const PAGES = {
  est: {inicio: estInicio, catalogo: estCatalogo, material: estMaterial, 'mis-prestamos': estMis},
  bib: {inicio: bibInicio, prestamo: bibPrestamo, devolucion: bibDevolucion, material: bibMaterial},
  adm: {inicio: admInicio, usuarios: admUsuarios, reportes: admReportes, seguridad: admSeguridad}
};
