const credencial =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vRIk9-wyk1WyU_4lTWjLucuXSHAYXGsgu0gAhynPQXccaPfe6ANyGtcxPf1jcLDX0dA2Eb9OiE8N5T5/pub?gid=0&single=true&output=csv";

const cursos =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vRIk9-wyk1WyU_4lTWjLucuXSHAYXGsgu0gAhynPQXccaPfe6ANyGtcxPf1jcLDX0dA2Eb9OiE8N5T5/pub?gid=1938613270&single=true&output=csv";

const bolsas =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vRIk9-wyk1WyU_4lTWjLucuXSHAYXGsgu0gAhynPQXccaPfe6ANyGtcxPf1jcLDX0dA2Eb9OiE8N5T5/pub?gid=1748874256&single=true&output=csv";

window.addEventListener("DOMContentLoaded", init);

const loaderElem = document.querySelector(".loader");
const credencialTituloElem = document.querySelector("#credencialTitulo");
const credencialCreditosElem = document.querySelector("#credencialCreditos");
const credencialLogroElem = document.querySelector("#credencialLogro");
const credencialJustificacionElem = document.querySelector("#credencialJustificacion");
const credencialCriteriosElem = document.querySelector("#credencialCriterios");
const tabsContainerElem = document.querySelector("#tabs-container");

function init() {
  // Las bolsas son opcionales: si su hoja no carga, los cursos se pintan sin agrupar.
  const cargaBolsas = parseCsv(bolsas).catch((error) => {
    console.warn("No se pudieron cargar las bolsas; se muestran los cursos sin agrupar.", error);
    return [];
  });

  Promise.all([parseCsv(credencial), parseCsv(cursos), cargaBolsas])
    .then(([infoCredencial, infoCursos, infoBolsas]) => printInfo(infoCredencial, infoCursos, infoBolsas))
    .catch((error) => {
      console.error("Error cargando la información de la credencial:", error);
      mostrarError();
    });
}

function parseCsv(url) {
  return new Promise((resolve, reject) => {
    Papa.parse(url, {
      download: true,
      header: true,
      // "greedy" también descarta filas con solo separadores (",,"), que Sheets suele exportar.
      skipEmptyLines: "greedy",
      complete: (result) => resolve(result.data),
      error: reject,
    });
  });
}

function printInfo(credencial, cursos, bolsas) {
  // Sin estas dos hojas no hay nada que mostrar: se trata como error de carga.
  if (!credencial?.length || !cursos?.length) {
    throw new Error("La hoja Credencial o la hoja Cursos llegó vacía.");
  }

  credencialTituloElem.innerHTML = credencial[0].Nombre;
  credencialCreditosElem.innerHTML = credencial[0].Creditos;
  credencialLogroElem.innerHTML = credencial[0].Logro;
  credencialJustificacionElem.innerHTML = createLi(credencial[0].Justificacion);
  credencialCriterios.innerHTML = credencial[0].Criterios;

  const cursosValidos = cursos.filter((curso) => curso.Nombre?.trim());
  const agrupadores = agruparPor(cursosValidos, (curso) => curso.Agrupador?.trim() || "Otros cursos");

  tabsContainerElem.innerHTML = createAgrupadores(agrupadores, bolsas ?? []);
  tabsContainerElem.addEventListener("change", mostrarPanelSeleccionado);
  tabsContainerElem.addEventListener("click", cerrarBolsasAlElegirCursoSuelto);
  // `toggle` no burbujea: se escucha en fase de captura para recibirlo de todas las bolsas.
  tabsContainerElem.addEventListener("toggle", seleccionarCursoAlAbrirBolsa, true);
  hideLoader();
}

/** Agrupa conservando el orden en que aparece cada clave por primera vez. */
function agruparPor(lista, obtenerClave) {
  const grupos = new Map();
  lista.forEach((item) => {
    const clave = obtenerClave(item);
    if (!grupos.has(clave)) grupos.set(clave, []);
    grupos.get(clave).push(item);
  });
  return [...grupos];
}

/**
 * Pestañas horizontales: una por cada valor de la columna Agrupador.
 * Cada pestaña tiene su propio menú lateral de cursos y bolsas.
 */
function createAgrupadores(agrupadores, bolsas) {
  let labels = "";
  let panels = "";

  agrupadores.forEach(([nombre, cursosAgrupador], index) => {
    const idAgrupador = `agrupador-${index}`;
    const esPrimero = index === 0;

    labels += createRadio(idAgrupador, "agrupadores", `panel-${idAgrupador}`, esPrimero);
    labels += `<label for="${idAgrupador}">${nombre}</label>`;
    panels += `
      <div id="panel-${idAgrupador}" class="horizontal-tab-content" ${esPrimero ? "" : "hidden"}>
        ${createCursosAgrupador(idAgrupador, cursosAgrupador, bolsas)}
      </div>`;
  });

  // Con un solo agrupador la barra de pestañas no aporta nada.
  return `
    <div class="col-12 horizontal-tabs">
      <div class="horizontal-tab-labels" ${agrupadores.length > 1 ? "" : "hidden"}>${labels}</div>
      <div class="horizontal-tab-contents">${panels}</div>
    </div>
  `;
}

function createCursosAgrupador(idAgrupador, cursosAgrupador, bolsas) {
  const items = cursosAgrupador.map((curso, index) => ({ id: `${idAgrupador}-curso-${index}`, curso }));
  const contents = items.map(({ id, curso }, index) => createContent(id, curso, index !== 0)).join("");

  return `
    <div class="tabs row">
      <div class="tab-labels col-4 p-r-3 m-b-3">${createMenu(items, bolsas, `cursos-${idAgrupador}`)}</div>
      <div class="col-8">${contents}</div>
    </div>
  `;
}

/**
 * Construye el menú lateral respetando el orden de la hoja de cursos:
 * los cursos sin bolsa se pintan como botón individual y los cursos de una
 * misma bolsa se agrupan en un desplegable, ubicado donde aparece su primer curso.
 */
function createMenu(items, bolsas, nombreRadio) {
  const bolsasPorId = new Map(
    bolsas
      .map((bolsa) => [String(bolsa.id ?? "").trim(), bolsa])
      .filter(([id]) => id !== "")
  );
  const grupos = [];
  const gruposPorBolsa = new Map();

  items.forEach((item) => {
    const idBolsa = String(item.curso.Bolsa ?? "").trim();
    // Un curso sin bolsa (o con una bolsa que no existe) se pinta como botón individual.
    const bolsa = idBolsa ? bolsasPorId.get(idBolsa) : undefined;

    if (!bolsa) {
      grupos.push({ bolsa: null, items: [item] });
      return;
    }

    if (!gruposPorBolsa.has(idBolsa)) {
      const grupo = { bolsa, items: [] };
      gruposPorBolsa.set(idBolsa, grupo);
      grupos.push(grupo);
    }
    gruposPorBolsa.get(idBolsa).items.push(item);
  });

  const idSeleccionado = items[0]?.id;
  const createBoton = ({ id, curso }) =>
    createRadio(id, nombreRadio, `contenido-${id}`, id === idSeleccionado) + createLabel(id, curso);

  return grupos
    .map(({ bolsa, items: itemsGrupo }) => {
      if (!bolsa) return createBoton(itemsGrupo[0]);
      // Si la bolsa contiene el curso seleccionado por defecto, se muestra abierta.
      const abierta = itemsGrupo.some(({ id }) => id === idSeleccionado);
      return createBolsa(bolsa, itemsGrupo.map(createBoton).join(""), abierta, `bolsas-${nombreRadio}`);
    })
    .join("");
}

/** Muestra el panel asociado al radio seleccionado y oculta los demás del mismo nivel. */
function mostrarPanelSeleccionado(event) {
  const panel = document.getElementById(event.target.dataset?.panel);
  if (!panel) return;
  for (const hermano of panel.parentElement.children) {
    hermano.hidden = hermano !== panel;
  }
}

/**
 * Al elegir un curso que no pertenece a ninguna bolsa, cierra las bolsas abiertas
 * de su menú. Se escucha `click` (y no `change`) para que también funcione al
 * volver a pulsar un curso que ya estaba seleccionado: el clic en su label se
 * reenvía al radio, que es el `target` aquí.
 */
function cerrarBolsasAlElegirCursoSuelto(event) {
  const radio = event.target;
  if (!radio.matches?.('.tab-labels input[type="radio"]') || radio.closest(".bolsa")) return;
  radio.closest(".tab-labels").querySelectorAll(".bolsa[open]").forEach((bolsa) => {
    bolsa.open = false;
  });
}

/**
 * Al abrir una bolsa se activa su primer curso, para que el menú no siga
 * resaltando un curso de fuera. Si el curso activo ya está en la bolsa, se respeta.
 */
function seleccionarCursoAlAbrirBolsa(event) {
  const bolsa = event.target;
  if (!bolsa.matches?.(".bolsa") || !bolsa.open) return;
  const menu = bolsa.closest(".tab-labels");
  const activo = menu.querySelector('input[type="radio"]:checked');
  if (activo && bolsa.contains(activo)) return;

  const primero = bolsa.querySelector('input[type="radio"]');
  if (!primero) return;
  primero.checked = true;
  // Asignar `checked` no dispara `change`: se emite para que se muestre su contenido.
  primero.dispatchEvent(new Event("change", { bubbles: true }));
}

/**
 * Las bolsas de un mismo menú comparten `name`: el navegador mantiene abierta
 * solo una a la vez (al abrir una, cierra la otra).
 */
function createBolsa(bolsa, botones, abierta, nombreGrupo) {
  return `
    <details class="bolsa" name="${nombreGrupo}" ${abierta ? "open" : ""}>
      <summary class="border">
        <div class="bolsa-info">
          <p class="bolsa-nombre">${bolsa.Nombre}</p>
          ${bolsa.Descripcion ? `<p class="bolsa-descripcion">${bolsa.Descripcion}</p>` : ""}
        </div>
        <span class="arrow">
          <svg focusable="false" fill="currentColor" aria-hidden="true" viewBox="0 0 24 24">
            <path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"></path>
          </svg>
        </span>
      </summary>
      <div class="bolsa-cursos">${botones}</div>
    </details>
  `;
}

function createContent(id, curso, oculto) {
  let content = `
    <div id="contenido-${id}" class="tab-content" ${oculto ? "hidden" : ""}>
              <h1 class="lined m-b-2">${curso.Nombre}</h1>
              <h2 class="icon left m-b-2"><img src="img/icons/icon-obtiene.png" alt=""> Descripción</h2>
              <p class="m-b-2">${curso.Descripcion}</p>
              <p ><strong>Nivel: </strong>${curso.Nivel}</p>
              <p class="m-b-2"><strong>Prerrequisito: </strong>${curso.Prerequisito}</p>
              <div class="metadata">
                <div class="metadata-item ">
                  <div class="credits border">
                    <h2 class="p-t-1">${curso.Creditos}</h2>
                    <span class="${curso.Requisito} p-x-1">Créditos</span>
                  </div>
                </div>
                <div class="metadata-item ${curso.Requisito}">
                  <p class="m-b-1"><b>Curso obligatorio o electivo</b></p>
                  <div class="color">
                    ${curso.Requisito}
                  </div>
                </div>
                <div class="metadata-item">
                  <p class="m-b-1"><b>Facultad(es)</b></p>
                  <div>${curso.Facultad}</div>
                </div>
              </div>
              <div class="m-y-3">
                <details name="accordion-group-2" class="m-b-3">
                  <summary>
                    <h3>Resultados de aprendizaje</h3>
                    <span class="arrow">
                      <svg class="MuiSvgIcon-root MuiSvgIcon-fontSizeMedium css-vubbuv" focusable="false"
                        fill="currentColor" aria-hidden="true" viewBox="0 0 24 24" data-testid="KeyboardArrowDownIcon">
                        <path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"></path>
                      </svg>
                    </span>
                  </summary>
                  <div class="content p-y-2">
                    <ul>
                      ${createLi(curso.Objetivos)}
                    </ul>
                  </div>
                </details>
                <details name="accordion-group-2" class="m-b-3">
                  <summary>
                    <h3>Metodología</h3>
                    <span class="arrow">
                      <svg class="MuiSvgIcon-root MuiSvgIcon-fontSizeMedium css-vubbuv" focusable="false"
                        fill="currentColor" aria-hidden="true" viewBox="0 0 24 24" data-testid="KeyboardArrowDownIcon">
                        <path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"></path>
                      </svg>
                    </span>
                  </summary>
                  <div class="content p-y-2">
                    <p class="m-b-2">${curso.Metodologia}</p>
                  </div>
                </details>
                <details name="accordion-group-2" class="m-b-2">
                  <summary>
                    <h3>Aportes al proyecto integrador</h3>
                    <span class="arrow">
                      <svg class="MuiSvgIcon-root MuiSvgIcon-fontSizeMedium css-vubbuv" focusable="false"
                        fill="currentColor" aria-hidden="true" viewBox="0 0 24 24" data-testid="KeyboardArrowDownIcon">
                        <path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"></path>
                      </svg>
                    </span>
                  </summary>
                  <div class="content p-y-2">
                    <p class="m-b-2">${curso.Aportes}</p>
                  </div>
                </details>
              </div>
            </div>
  `;
  return content;
}

function createLabel(id, curso) {
  let labelElement = `
    <label for="${id}" class="border">
                <h5 class="number ${curso.Requisito} m-0">${curso.Orden}</h5>
                <p>${curso.Nombre}</p>
                <div class="actions">
                  <span class="ca">
                    <svg class="MuiSvgIcon-root MuiSvgIcon-fontSizeMedium css-vubbuv" focusable="false"
                      fill="currentColor" aria-hidden="true" viewBox="0 0 24 24" data-testid="KeyboardArrowDownIcon">
                      <path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"></path>
                    </svg>
                  </span>
                  <span>+</span>
                </div>
              </label>
  `;

  return labelElement;
}

function createRadio(id, name, panelId, checked = false) {
  return `<input type="radio" id="${id}" name="${name}" data-panel="${panelId}" ${checked ? "checked" : ""}>`;
}

function createLi(data) {
  let datasplit = data.split("|");
  let liElements = "";
  datasplit.forEach((string) => {
    liElements += `<li>${string}</li>`;
  });
  return liElements;
}

/**
 * Reemplaza la animación de carga por un aviso de error con opción de reintentar,
 * para que la página no se quede cargando indefinidamente.
 */
function mostrarError() {
  loaderElem.classList.add("loader-error");
  loaderElem.innerHTML = `
    <div class="loader-error-mensaje" role="alert">
      <p class="loader-error-titulo">No se pudo cargar la información de la credencial.</p>
      <p>Intenta de nuevo en unos minutos. Si el problema continúa, avisa al equipo que administra la información.</p>
      <button type="button" class="loader-error-boton">Reintentar</button>
    </div>
  `;
  loaderElem.querySelector("button").addEventListener("click", () => location.reload());
}

function hideLoader() {
  loaderElem.style.top = "-100vw";
  setTimeout(() => {
    loaderElem.style.zIndex = 0;
    loaderElem.style.display = "none";
  }, 800);
}
