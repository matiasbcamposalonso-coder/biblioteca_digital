# Biblioteca Digital INACAP · Prototipo de alta fidelidad

Mockup interactivo del **Sistema de Gestión de Biblioteca Digital** (Evaluación 4 · Metodología Ágil Scrum · INACAP).

Está hecho con HTML, CSS y JavaScript, sin frameworks ni instalación. Funciona en el navegador con datos ficticios.

## Cómo abrirlo

- **En línea:** GitHub Pages (ver el enlace en la descripción del repositorio).
- **En el computador:** descargar el repositorio (Code → Download ZIP), descomprimirlo y abrir `index.html` con doble clic en Chrome o Edge.

## Estructura del proyecto

```
biblioteca-digital/
├── index.html                 Estructura de la página; carga los estilos y los scripts
├── css/
│   ├── base.css               Variables de color por perfil, tipografía y estructura general
│   ├── componentes.css        Tarjetas, botones, formularios, tablas, insignias, modales, correo
│   ├── paginas.css            Estilos de cada perfil y de las pantallas de inicio de sesión
│   └── responsive.css         Adaptación a tablet y teléfono
└── js/
    ├── config.js              Reglas del negocio (CFG), perfiles y estado en memoria
    ├── utils.js               Fechas, búsquedas en los datos, insignias de estado
    ├── iconos.js              Íconos SVG y portadas de libros generadas por código
    ├── seguridad.js           Hash de contraseñas PBKDF2 y política de contraseña segura
    ├── servicios.js           Registro de auditoría y correo simulado
    ├── interfaz.js            Avisos emergentes, ventanas modales y «Modo revisión»
    ├── datos.js               Datos de prueba, expiración de solicitudes y cola de reservas
    ├── sesion.js              Inicio/cierre de sesión y cierre por inactividad
    ├── router.js              Navegación con control de acceso por perfil
    ├── paginas/
    │   ├── auth.js            Login, bloqueo, recuperación y activación de cuenta
    │   ├── estudiante.js      Catálogo, ficha del material, préstamos y reservas
    │   ├── bibliotecario.js   Préstamos, devoluciones y colección
    │   └── administrador.js   Usuarios, reportes, seguridad y auditoría
    ├── rutas.js               Qué pantalla corresponde a cada dirección
    ├── acciones.js            Qué hace cada botón y formulario
    └── app.js                 Punto de entrada: carga los datos y dibuja la primera pantalla
```

Los scripts se cargan en orden desde `index.html`: cada archivo usa lo que definen los anteriores.

### Cómo funciona

1. **Datos:** `config.js` crea el objeto `S` con listas de usuarios, materiales, ejemplares, préstamos, reservas y auditoría. Simula las tablas de la base de datos. `datos.js` lo llena con datos de prueba.
2. **Navegación:** cada pantalla tiene una dirección, por ejemplo `#/est/catalogo` o `#/adm/usuarios`. `router.js` lee la dirección, revisa que el perfil tenga permiso y llama a la función que dibuja esa pantalla (`rutas.js`).
3. **Pantallas:** las funciones de `js/paginas/` devuelven el HTML de cada pantalla a partir de los datos.
4. **Acciones:** los botones tienen un atributo `data-act` y los formularios `data-form`. `acciones.js` escucha los clics, ejecuta la regla que corresponde, guarda el cambio en `S`, registra el evento en la auditoría y vuelve a dibujar la pantalla.

## Dónde está cada caso de uso

| Caso de uso | Archivo | Función |
|---|---|---|
| CU01 Iniciar sesión · CU03 Bloqueo tras 5 intentos | `js/paginas/auth.js` | `onLogin` |
| CU02 Recuperar contraseña | `js/paginas/auth.js` | `onRecuperar`, `onRestablecer` |
| CU04 Buscar · CU05 Búsqueda avanzada | `js/paginas/estudiante.js` | `filtrarCatalogo`, `estCatalogo` |
| CU06 Solicitar o reservar | `js/acciones.js` | `est-solicitar`, `est-reservar` |
| CU07 Cancelar reserva · CU08 Mis préstamos | `js/paginas/estudiante.js`, `js/acciones.js` | `estMis`, `est-cancelar` |
| CU09 Registrar préstamo · CU10 Verificar reglas | `js/paginas/bibliotecario.js` | `bibPrestamo`, `verificarPrestamo` |
| CU11 Registrar devolución · CU12 Notificación | `js/acciones.js`, `js/datos.js` | `bib-devolver`, `asignarSiguiente` |
| CU13 Gestionar material | `js/paginas/bibliotecario.js` | `bibMaterial`, `modalCopias` |
| CU14 Usuarios y perfiles | `js/paginas/administrador.js` | `admUsuarios` |
| CU15 Contraseña segura | `js/seguridad.js` | `politica`, `fuerza` |
| CU16 Reportes | `js/paginas/administrador.js` | `admReportes` |
| CU17 Auditoría | `js/servicios.js`, `js/paginas/administrador.js` | `log`, `segAuditoria` |
| Control de acceso por perfil | `js/router.js` | `render`, `pg403` |

Las reglas del negocio (7 días de préstamo, máximo 3 préstamos, 48 h para retirar, 5 intentos, 15 minutos de bloqueo y de inactividad) están en `CFG`, en `js/config.js`. Se cambian en un solo lugar.

## Cuentas de prueba

| Perfil | Correo | Contraseña |
|---|---|---|
| Estudiante | camila.rojas@demo.inacapmail.cl | `Lectura#2026` |
| Estudiante (préstamo atrasado) | diego.soto@demo.inacapmail.cl | `Lectura#2026` |
| Estudiante (límite de 3 préstamos) | valentina.munoz@demo.inacapmail.cl | `Lectura#2026` |
| Bibliotecario | jorge.perez@demo.inacap.cl | `Catalogo#2026` |
| Administrador | andrea.fuentes@demo.inacap.cl | `Gestion#2026!` |

> El botón **«Bandeja de correo»** (abajo a la derecha) simula el servicio de correo institucional.
> El interruptor **«Modo revisión (CU/HU)»** muestra en cada pantalla los casos de uso que cubre.

## Integrantes

- Matías Campos Alonso
- Javier Inalef Paillalafquen

Docente: Franco Fossati Cordero · Sección IEC-N2-C1
