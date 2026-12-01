/* app.js · Punto de entrada: carga los datos guardados (o los de prueba) y dibuja la primera pantalla. */
'use strict';

// ---------- Inicio ----------
async function iniciar(){
  // Si hay datos guardados en el navegador se usan; si no, se crean los datos de prueba.
  if (!cargar()){ await seed(); guardar(); }
  updFab();
  document.getElementById('loader').remove();
  render();
}
iniciar().catch(err => { document.getElementById('loader').textContent = 'No se pudo iniciar el prototipo: ' + err.message; });
