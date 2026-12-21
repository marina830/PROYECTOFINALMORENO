/* ============================
   COTAMAR - Cotizador de Viajes (Final)
   - Carga asíncrona de JSON (destinos/config)
   - HTML dinámico (destinos/paises)
   - SweetAlert2 (sin alert nativo)
   - Flatpickr dd/mm/aaaa
   - Objetos, arrays, funciones y LocalStorage
============================ */

// --------- UI ---------
const UI = {
  form: document.getElementById("formCotizacion"),
  pais: document.getElementById("pais"),
  destino: document.getElementById("destino"),
  salida: document.getElementById("salida"),
  regreso: document.getElementById("regreso"),
  adultos: document.getElementById("adultos"),
  menores: document.getElementById("menores"),
  resultado: document.getElementById("resultadoCotizacion"),
  infoEmpresa: document.getElementById("infoEmpresa"),
  formReintegro: document.getElementById("formReintegro"),
  reintegroForm: document.getElementById("reintegroForm"),
  btnMenu: document.getElementById("btnMenu"),
  menu: document.querySelector(".menu"),
  linkQuienes: document.getElementById("linkQuienes"),
  linkReintegro: document.getElementById("linkReintegro"),
};

// --------- Flatpickr refs (globales) ---------
let fpSalida = null;
let fpRegreso = null;

// --------- Helpers ---------
const formatMoney = (value, currency) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(value);

const diffDays = (from, to) => Math.ceil((to - from) / (1000 * 60 * 60 * 24));

const toDMY = (d) => {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};
const parseDMY = (str) => {
  const [dd, mm, yyyy] = str.split("/").map(Number);
  return new Date(yyyy, mm - 1, dd);
};

// --------- Lógica de negocio ---------
class Cotizador {
  constructor(destinos, config) {
    this.destinos = destinos; // [{id,nombre,pais,precioBaseUSD}]
    this.config = config;     // impuestos, monedas, descuentos, min/max días
  }
  getDestinoById(id) { return this.destinos.find(d => d.id === id); }

  calcular({ destinoId, dias, adultos, menores }) {
    const destino = this.getDestinoById(destinoId);
    if (!destino) throw new Error("Destino no encontrado");

    const base = destino.precioBaseUSD;                 // USD/día adulto
    const baseMenor = base * this.config.descuentos.menor;

    const subtotalUSD = (adultos * base + menores * baseMenor) * dias;
    const iva   = subtotalUSD * this.config.impuestos.iva;
    const tasas = subtotalUSD * this.config.impuestos.tasas;
    const totalUSD = subtotalUSD + iva + tasas;
    const totalARS = totalUSD * this.config.monedas.USD_ARS;

    return { destino: destino.nombre, pais: destino.pais, dias, adultos, menores,
             subtotalUSD, iva, tasas, totalUSD, totalARS };
  }
}

// --------- Estado de datos ---------
let DATA = { destinos: [], config: null, cotizador: null };

// --------- Carga de datos ---------
async function cargarDatos() {
  try {
    const [resDest, resCfg] = await Promise.all([
      fetch("data/destinos.json"),
      fetch("data/config.json"),
    ]);
    if (!resDest.ok || !resCfg.ok) throw new Error("No se pudieron cargar los datos");

    const destinosJson = await resDest.json();
    const configJson   = await resCfg.json();

    DATA.destinos = destinosJson.destinos;
    DATA.config   = configJson;
    DATA.cotizador = new Cotizador(DATA.destinos, DATA.config);

    renderizarPaises();
    renderizarDestinos();

    initDatePickers(); // 1) crea los calendarios dd/mm/aaaa
    precargarCampos(); // 2) aplica valores guardados si existen
  } catch (err) {
    Swal.fire({
      icon: "error",
      title: "Error al cargar datos",
      text: "Revisá que existan /data/destinos.json y /data/config.json",
    });
  }
}

// --------- Render dinámico ---------
function renderizarPaises() {
  const paises = Array.from(new Set(DATA.destinos.map(d => d.pais))).sort();
  UI.pais.innerHTML = ['<option value="">Seleccionar</option>', ...paises.map(p => `<option>${p}</option>`)].join("");
  if (!UI.pais.value) UI.pais.value = "Argentina";
}
function renderizarDestinos() {
  UI.destino.innerHTML = ['<option value="">Seleccionar</option>',
    ...DATA.destinos.map(d => `<option value="${d.id}">${d.nombre}</option>`)].join("");
}

// --------- Datepickers dd/mm/aaaa ---------
function initDatePickers() {
  const hoy = new Date();
  const dSalida = new Date(hoy); dSalida.setDate(hoy.getDate() + 7);
  const dRegreso = new Date(hoy); dRegreso.setDate(hoy.getDate() + 14);

  fpSalida = flatpickr("#salida", {
    dateFormat: "d/m/Y",
    locale: flatpickr.l10ns.es,
    defaultDate: toDMY(dSalida),
    minDate: toDMY(hoy),
    onChange: (sel) => {
      if (sel[0]) fpRegreso.set("minDate", toDMY(sel[0]));
    }
  });

  fpRegreso = flatpickr("#regreso", {
    dateFormat: "d/m/Y",
    locale: flatpickr.l10ns.es,
    defaultDate: toDMY(dRegreso),
    minDate: toDMY(dSalida)
  });
}

// --------- Precarga (localStorage) ---------
function precargarCampos() {
  const guardado = localStorage.getItem("ultimaCotizacion");
  if (!guardado) return;

  try {
    const last = JSON.parse(guardado);
    if (last.pais) UI.pais.value = last.pais;

    const dest = DATA.destinos.find(d => d.nombre === last.destino);
    if (dest) UI.destino.value = dest.id;

    if (typeof last.adultos === "number") UI.adultos.value = last.adultos;
    if (typeof last.menores === "number") UI.menores.value = last.menores;

    // Fechas guardadas en ISO -> mostrar dd/mm/aaaa en pickers
    if (last.salida && last.regreso && fpSalida && fpRegreso) {
      fpSalida.setDate(toDMY(new Date(last.salida)), true, "d/m/Y");
      fpRegreso.setDate(toDMY(new Date(last.regreso)), true, "d/m/Y");
    }
  } catch { /* no-op */ }
}

// --------- Validación ---------
function validarEntradas() {
  const destinoId = UI.destino.value;
  const adultos = parseInt(UI.adultos.value, 10);
  const menores = parseInt(UI.menores.value, 10);
  const salidaStr = UI.salida.value.trim();   // dd/mm/aaaa
  const regresoStr = UI.regreso.value.trim(); // dd/mm/aaaa

  if (!destinoId || !salidaStr || !regresoStr || adultos < 1 || menores < 0) {
    Swal.fire({ icon: "warning", title: "Faltan datos", text: "Completá todos los campos." });
    return null;
  }

  const salida = parseDMY(salidaStr);
  const regreso = parseDMY(regresoStr);
  if (isNaN(salida) || isNaN(regreso) || regreso <= salida) {
    Swal.fire({ icon: "warning", title: "Fechas inválidas", text: "El regreso debe ser posterior a la salida." });
    return null;
  }

  const dias = diffDays(salida, regreso);
  const { minDias: min, maxDias: max } = DATA.config;
  if (dias < min || dias > max) {
    Swal.fire({ icon: "info", title: "Duración fuera de rango", text: `La duración debe ser entre ${min} y ${max} días.` });
    return null;
  }

  return { destinoId, salida, regreso, dias, adultos, menores };
}

// --------- Resultado ---------
function renderResultado(res) {
  const detalle = [
    `Destino: ${res.destino} (${res.pais})`,
    `Duración: ${res.dias} días`,
    `Adultos: ${res.adultos}  |  Menores: ${res.menores}`,
    `Subtotal: ${formatMoney(res.subtotalUSD, "USD")}`,
    `IVA: ${formatMoney(res.iva, "USD")}  |  Tasas: ${formatMoney(res.tasas, "USD")}`,
    ` Total: ${formatMoney(res.totalUSD, "USD")}  (≈ ${formatMoney(res.totalARS, "ARS")})`,
  ].join("\n");
  UI.resultado.textContent = detalle;
}

// --------- Menú / info ---------
function toggleMenu() {
  const expanded = UI.btnMenu.getAttribute("aria-expanded") === "true";
  UI.btnMenu.setAttribute("aria-expanded", String(!expanded));
  UI.menu.setAttribute("aria-expanded", String(!expanded));
}
function cerrarMenu() {
  UI.btnMenu.setAttribute("aria-expanded", "false");
  UI.menu.setAttribute("aria-expanded", "false");
}
function mostrarInfo() {
  UI.infoEmpresa.innerHTML = `
     <strong>COTAMAR</strong> es una consultora de viajes pensada y diseñada por un matrimonio argentino apasionado por recorrer el mundo. 
    <br><br>
    Hace más de 15 años que viajan en sus tiempos libres y decidieron compartir su experiencia ayudando a otras personas a planificar viajes únicos y accesibles.
    <br><br>
    <em>Todo es posible... ¡tu viaje también!</em>
  `;
  UI.infoEmpresa.style.display = "block";
  UI.formReintegro.style.display = "none";
}
function mostrarReintegro() {
  UI.formReintegro.style.display = "block";
  UI.infoEmpresa.style.display = "none";
}

// --------- Eventos ---------
document.addEventListener("DOMContentLoaded", cargarDatos);

UI.btnMenu?.addEventListener("click", toggleMenu);
document.addEventListener("click", (e) => {
  if (!UI.menu.contains(e.target)) cerrarMenu();
});

UI.linkQuienes.addEventListener("click", (e) => { e.preventDefault(); mostrarInfo(); cerrarMenu(); });
UI.linkReintegro.addEventListener("click", (e) => { e.preventDefault(); mostrarReintegro(); cerrarMenu(); });

UI.reintegroForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const voucher = document.getElementById("voucher").value.trim();
  const doc = document.getElementById("documento").value.trim();
  if (voucher && doc) {
    Swal.fire({ icon: "success", title: "Solicitud enviada", text: "Nos contactaremos pronto." });
    UI.reintegroForm.reset();
  } else {
    Swal.fire({ icon: "warning", title: "Campos incompletos", text: "Completá voucher y documento." });
  }
});

// --------- Submit principal ---------
UI.form.addEventListener("submit", (e) => {
  e.preventDefault();
  const datos = validarEntradas();
  if (!datos) return;

  const res = DATA.cotizador.calcular({
    destinoId: datos.destinoId,
    dias: datos.dias,
    adultos: datos.adultos,
    menores: datos.menores
  });

  renderResultado(res);

  // Persistir última cotización (ISO para robustez)
  const destino = DATA.cotizador.getDestinoById(datos.destinoId).nombre;
  localStorage.setItem("ultimaCotizacion", JSON.stringify({
    pais: UI.pais.value,
    destino,
    salida: datos.salida.toISOString(),
    regreso: datos.regreso.toISOString(),
    adultos: datos.adultos,
    menores: datos.menores,
    totalUSD: res.totalUSD,
    totalARS: res.totalARS
  }));
});
