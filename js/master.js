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
const labelsElem = document.querySelector("#labels");

function init() {
  Promise.all([parseCsv(credencial), parseCsv(cursos), parseCsv(bolsas)])
    .then(([infoCredencial, infoCursos, infoBolsas]) => printInfo(infoCredencial, infoCursos, infoBolsas))
    .catch((error) => console.error("Error cargando la información de la credencial:", error));
}

function parseCsv(url) {
  return new Promise((resolve, reject) => {
    Papa.parse(url, {
      download: true,
      header: true,
      skipEmptyLines: true,
      complete: (result) => resolve(result.data),
      error: reject,
    });
  });
}

function printInfo(credencial, cursos, bolsas) {
  let radios = "";
  let contents = "";

  if (credencial?.length && cursos?.length) {
    credencialTituloElem.innerHTML = credencial[0].Nombre;
    credencialCreditosElem.innerHTML = credencial[0].Creditos;
    credencialLogroElem.innerHTML = credencial[0].Logro;
    credencialJustificacionElem.innerHTML = createLi(credencial[0].Justificacion);
    credencialCriterios.innerHTML = credencial[0].Criterios;

    const cursosValidos = cursos.filter((curso) => curso.Nombre?.trim());

    cursosValidos.forEach((curso, index) => {
      radios += createRadio(index);
      contents += createContent(index, curso);
    });

    insertBefore(labelsElem, radios);
    insertAfter(labelsElem, contents);
    labelsElem.innerHTML = createMenu(cursosValidos, bolsas ?? []);
    checkradio();
    hideLoader();
  }
}

/**
 * Construye el menú lateral respetando el orden de la hoja de cursos:
 * los cursos sin bolsa se pintan como botón individual y los cursos de una
 * misma bolsa se agrupan en un desplegable, ubicado donde aparece su primer curso.
 */
function createMenu(cursos, bolsas) {
  const bolsasPorId = new Map(bolsas.map((bolsa) => [String(bolsa.id).trim(), bolsa]));
  const grupos = [];
  const gruposPorBolsa = new Map();

  cursos.forEach((curso, index) => {
    const idBolsa = String(curso.Bolsa ?? "").trim();
    const bolsa = bolsasPorId.get(idBolsa);

    if (!bolsa) {
      grupos.push({ bolsa: null, items: [{ index, curso }] });
      return;
    }

    if (!gruposPorBolsa.has(idBolsa)) {
      const grupo = { bolsa, items: [] };
      gruposPorBolsa.set(idBolsa, grupo);
      grupos.push(grupo);
    }
    gruposPorBolsa.get(idBolsa).items.push({ index, curso });
  });

  return grupos
    .map(({ bolsa, items }) =>
      bolsa ? createBolsa(bolsa, items) : createLabel(items[0].index, items[0].curso)
    )
    .join("");
}

function createBolsa(bolsa, items) {
  const labels = items.map(({ index, curso }) => createLabel(index, curso)).join("");
  // Si la bolsa contiene el curso seleccionado por defecto, se muestra abierta.
  const abierta = items.some(({ index }) => index === 0) ? "open" : "";

  return `
    <details class="bolsa" ${abierta}>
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
      <div class="bolsa-cursos">${labels}</div>
    </details>
  `;
}

function createContent(Id, curso) {
  let contentId = Id + 1;
  let content = `
    <div id="content${contentId}" class="col-8 tab-content">
              <h1 class="lined m-b-2">${curso.Nombre}</h1>
              <h2 class="icon left m-b-2"><img src="img/icons/icon-obtiene.png" alt=""> Descripción</h2>
              <p class="m-b-2">${curso.Descripcion}</p>
              <p ><strong>Nivel: </strong>${curso.Nivel}</p>
              <p class="m-b-2"><strong>Prerequisito: </strong>${curso.Prerequisito}</p>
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

function createLabel(Id, curso) {
  let labelId = Id + 1;
  let labelElement = `
    <label for="tab${labelId}" class="border">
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

function checkradio() {
  const radioButtons = document.getElementsByName("tabs");
  radioButtons[0].defaultChecked = true;
}

function insertBefore(el, htmlString) {
  el.insertAdjacentHTML("beforebegin", htmlString);
}

function insertAfter(el, htmlString) {
  el.insertAdjacentHTML("afterEnd", htmlString);
}

function createRadio(Id) {
  let radioId = Id + 1;
  let radioElement = `<input type="radio" id="tab${radioId}" name="tabs">`;

  return radioElement;
}

function createLi(data) {
  let datasplit = data.split("|");
  let liElements = "";
  datasplit.forEach((string) => {
    liElements += `<li>${string}</li>`;
  });
  return liElements;
}

function hideLoader() {
  loaderElem.style.top = "-100vw";
  setTimeout(() => {
    loaderElem.style.zIndex = 0;
    loaderElem.style.display = "none";
  }, 800);
}
