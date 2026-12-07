# Credencial V3

Página que presenta una credencial académica y sus cursos. Todo el contenido (datos de la credencial, cursos, pestañas y bolsas) se lee de un Excel publicado en Google Sheets, así que se puede actualizar sin tocar el código.

## Guía de llenado del Excel

Qué columnas tiene cada hoja y qué se ve en la página según cómo se llenen:
[Guía de llenado del Excel de la credencial](https://claude.ai/artifact/QugP1HCFb3VGhUsYBey3vM?sk=OTQv1n4Y3j7IOmLwxThxiQ#03199f7f-b15e)

## Cómo funciona

1. `credencial.html` carga [PapaParse](https://www.papaparse.com/) y `js/master.js`.
2. `js/master.js` descarga en CSV las tres hojas publicadas del Excel:

   | Hoja       | Constante en `master.js` | Contenido                                                                 |
   | ---------- | ------------------------ | ------------------------------------------------------------------------- |
   | Credencial | `credencial`             | Título, créditos, logro, justificación y criterios (solo la primera fila) |
   | Cursos     | `cursos`                 | Un curso por fila                                                         |
   | Bolsas     | `bolsas`                 | Grupos de cursos del menú lateral (opcional)                              |

3. Con esos datos arma:
   - una pestaña por cada valor de la columna `Agrupador` de Cursos,
   - en cada pestaña, un menú lateral con los cursos sueltos y las bolsas (cursos agrupados por la columna `Bolsa`),
   - la ficha de cada curso.

Para usar otro Excel, publícalo en la web como CSV (Archivo → Compartir → Publicar en la web) y reemplaza las tres URL al inicio de `js/master.js`.

Si la información no se puede cargar (hoja vacía, sin publicar o con columnas renombradas), la página muestra un aviso de error con un botón para reintentar; el detalle queda en la consola del navegador.

### Comportamiento del menú

- Solo una bolsa abierta a la vez por pestaña.
- Al abrir una bolsa se selecciona su primer curso, salvo que el curso activo ya esté dentro.
- Al hacer clic en un curso fuera de las bolsas, se cierran las bolsas abiertas.

## Estructura

```text
index.html        Contenedor que muestra credencial.html en un iframe
credencial.html   Página de la credencial
js/master.js      Carga de datos y construcción del contenido
css/              Estilos (master.css importa el resto)
fonts/            Work Sans
img/              Banner e íconos
```

## Ejecutar localmente

El navegador no carga las hojas de Google si se abre `credencial.html` directamente desde el disco (`file://`). Hay que servir la carpeta con un servidor local, por ejemplo:

- la extensión **Live Server** de VS Code, o
- `npx serve .` o `python -m http.server` desde la raíz del proyecto.

Luego abre `http://localhost:<puerto>/credencial.html`.

## Dependencias

Se carga por CDN; no hay que instalar nada:

- [PapaParse 5.1.0](https://www.papaparse.com/): lectura de los CSV.

El bloque de video comentado en `credencial.html` usa [lite-youtube](https://github.com/justinribeiro/lite-youtube); si se reactiva, hay que volver a cargar ese script.

## Flujo de trabajo

- Se trabaja en la rama `develop` y se integra a `main`.
- Mensajes de commit en español con prefijo `Feature:` o `Fix:`, por ejemplo `Feature: solo una bolsa abierta a la vez por agrupador`.
