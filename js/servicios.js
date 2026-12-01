/* servicios.js · Registro de auditoría (CU17) y envío de correos simulado (actor Servicio de correo institucional, CU12). */
'use strict';

// ---------- Auditoría y correo ----------
function log(tipo, detalle, quien){
  const u = cur();
  S.audit.unshift({id: uid('E'), fecha: new Date(), usuario: quien || (u ? u.correo : 'anónimo'), tipo, detalle, ip: fakeIp()});
  guardar();
}
function mail(para, asunto, cuerpo, link, linkTxt){
  S.mails.unshift({id: uid('C'), fecha: new Date(), para, asunto, cuerpo, link, linkTxt, leido: false});
  updFab(); guardar();
}
function updFab(){
  const n = S.mails.filter(m => !m.leido).length;
  document.getElementById('mail-fab').innerHTML = `${I('mail')}<span>Bandeja de correo</span><span class="demo">demo</span>${n ? `<span class="n">${n}</span>` : ''}`;
}
