/************************************************
 * CONTROL DE ENVÍOS
 * APP.JS
 * VERSIÓN 6.0
 ************************************************/

"use strict";


/************************************************
 * VARIABLES
 ************************************************/

let scanner = null;

let escaneando = false;

let enviando = false;

let ultimaGuia = "";

let guiaRegistradaActual = "";

let foliosVinculadosSesion = [];

let ultimaLectura = "";

let lecturasConsecutivas = 0;
const sonidoBeep = new Audio("beep.mp3");
sonidoBeep.preload = "auto";
const sonidoDuplicada = new Audio("duplicada.mp3");
sonidoDuplicada.preload = "auto";

/************************************************
 * CONFIGURACIÓN DE CONFIRMACIÓN
 ************************************************/

const LECTURAS_NECESARIAS = 3;


/************************************************
 * CONFIGURACIÓN DE PAQUETERÍAS
 ************************************************/
const CONFIG_SCANNER = {
    DHL: {
        formatos: [
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.CODE_39,
            Html5QrcodeSupportedFormats.CODE_93,
            Html5QrcodeSupportedFormats.ITF,
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E,
            Html5QrcodeSupportedFormats.CODABAR
        ],
        qrbox: {
            width: 300,
            height: 120
        }
    },

    ESTAFETA: {
        formatos: [
            Html5QrcodeSupportedFormats.PDF_417
        ],
        qrbox: {
            width: 300,
            height: 150
        }
            },

    UPS: {
        formatos: [
            Html5QrcodeSupportedFormats.CODE_128
        ],
        qrbox: {
            width: 320,
            height: 140
        }
    }

    }
};
/************************************************
 * INICIO DE LA APLICACIÓN
 ************************************************/

document.addEventListener(
    "DOMContentLoaded",
    iniciarApp
);


/************************************************
 * INICIAR APP
 ************************************************/

function iniciarApp() {

    console.log("================================");

    console.log(CONFIG.APP_NAME);

    console.log(
        "Versión:",
        CONFIG.VERSION
    );

    console.log(
        "Scanner dinámico activo"
    );

    console.log("================================");


    const boton =
        document.getElementById(
            "btnEscanear"
        );


    if (!boton) {

        console.error(
            "No existe el botón btnEscanear"
        );

        return;

    }


    boton.addEventListener("click", toggleScanner);

document.getElementById("btnVincular")
    .addEventListener("click", vincularFolio);

document.getElementById("usuario")
    .addEventListener("change", actualizarPrefijo);

document.getElementById("btnListo")
    .addEventListener("click", finalizarVinculacion);

actualizarPrefijo();

}

/************************************************
 * BOTÓN ESCÁNER
 ************************************************/

async function toggleScanner() {

    console.log("CLICK");


    if (escaneando) {

        await detenerScanner();

    } else {

        await iniciarScanner();

    }

}


/************************************************
 * INICIAR ESCÁNER
 ************************************************/

async function iniciarScanner() {

    try {

        const paqueteria =
            document.getElementById(
                "paqueteria"
            ).value;
document.getElementById("reader").dataset.paqueteria = paqueteria;

        const configuracion =
            CONFIG_SCANNER[paqueteria];


        if (!configuracion) {

            mostrarMensaje(
                "Paquetería no configurada.",
                "error"
            );

            return;

        }


        console.log(
            "Paquetería seleccionada:",
            paqueteria
        );


        console.log(
    "Formatos:",
    configuracion.formatos
);


        mostrarMensaje(
            "Abriendo cámara...",
            "ok"
        );


     scanner = new Html5Qrcode(
    "reader",
    {
        formatsToSupport: configuracion.formatos
    }
);

     await scanner.start(
    {
        facingMode: "environment"
    },
    {
        fps: 8,
        qrbox: configuracion.qrbox
    },
    codigoDetectado,
    errorEscaneo
);

        escaneando = true;


        document
            .getElementById(
                "btnEscanear"
            )
            .textContent =
            "Detener Escáner";


        mostrarMensaje(

            "Escáner " +
            paqueteria +
            " listo.",

            "ok"

        );


    } catch (error) {

        console.error(
            "ERROR AL INICIAR ESCÁNER:"
        );

        console.error(error);


        scanner = null;

        escaneando = false;


        mostrarMensaje(
            "No fue posible abrir la cámara.",
            "error"
        );

    }

}


/************************************************
 * DETENER ESCÁNER
 ************************************************/

async function detenerScanner() {

    try {

        if (scanner) {

            await scanner.stop();

            await scanner.clear();

        }

    } catch (error) {

        console.error(
            "Error al detener escáner:",
            error
        );

    }


    scanner = null;

    escaneando = false;


    document.getElementById(
        "reader"
    ).innerHTML = "";


    document.getElementById(
        "btnEscanear"
    ).textContent =
        "Iniciar Escáner";


    ultimaLectura = "";

    lecturasConsecutivas = 0;


    mostrarMensaje(
        "Escáner detenido.",
        "ok"
    );

}


/************************************************
 * CÓDIGO DETECTADO
 ************************************************/

async function codigoDetectado(texto) {
    if (enviando) return;
    texto = texto.trim();
    if (texto === "") return;
    mostrarMensaje("Código leído: " + texto, "info");
    console.log("Lectura bruta:", texto);
mostrarMensaje("Código detectado: " + texto, "info");
   // FILTRO ESPECIAL PARA DHL
const paqueteria = document.getElementById("paqueteria").value;

if (paqueteria === "DHL") {

    const digitos = texto.replace(/\D/g, "");

    if (digitos.length !== 10) {
        console.log("Código DHL ignorado:", texto);
        return;
    }

    texto = digitos;
}

else if (paqueteria === "UPS") {

    // UPS: conservar el número de rastreo completo
    texto = texto.replace(/\s/g, "").toUpperCase();

    // Formato UPS: 1Z + 16 caracteres
    if (!/^1Z[A-Z0-9]{16}$/.test(texto)) {
        console.log("Código UPS ignorado:", texto);
        return;
    }

}

   const guiaVisual = paqueteria === "ESTAFETA"
    ? texto.replace(/\D/g, "").slice(0, 22)
    : texto;

document.getElementById("guiaActual").textContent =
    "Guía detectada: " + guiaVisual;

    /********************************************
     * COMPROBAR LECTURAS REPETIDAS
     ********************************************/

    if (texto === ultimaLectura) {

        lecturasConsecutivas++;

    } else {

        ultimaLectura = texto;

        lecturasConsecutivas = 1;

    }


    console.log(
        "Lectura:",
        texto,
        "| Confirmaciones:",
        lecturasConsecutivas
    );


  /********************************************
 * ESPERAR CONFIRMACIÓN
 ********************************************/

if (lecturasConsecutivas < LECTURAS_NECESARIAS) {

    if (paqueteria !== "ESTAFETA") {
        mostrarMensaje(
            "Confirmando lectura " +
            lecturasConsecutivas +
            "/" +
            LECTURAS_NECESARIAS,
            "info"
        );
    }

    return;
}


    /********************************************
     * EVITAR DUPLICADO LOCAL
     ********************************************/

    if (texto === ultimaGuia) {

        return;

    }


    ultimaGuia = texto;

    enviando = true;


mostrarMensaje("Registrando guía: " + guiaVisual, "info");


    /********************************************
     * ENVIAR AL SERVIDOR
     ********************************************/

    try {

        const parametros =
            new URLSearchParams();


        parametros.append(
            "guia",
            texto
        );


        parametros.append(
            "usuario",
            document.getElementById(
                "usuario"
            ).value
        );


        const respuesta =
            await fetch(
                CONFIG.API_URL,
                {

                    method: "POST",

                    body: parametros

                }
            );


        console.log(
            "========== RESPUESTA =========="
        );


        console.log(
            "Status:",
            respuesta.status
        );


        console.log(
            "OK:",
            respuesta.ok
        );


        if (!respuesta.ok) {

            throw new Error(
                "Error HTTP: " +
                respuesta.status
            );

        }


        const datos =
            await respuesta.json();


        console.log(
            "Respuesta:",
            datos
        );


        /****************************************
         * MOSTRAR RESULTADO
         ****************************************/

        mostrarMensaje(

            datos.mensaje,

            datos.ok
                ? "ok"
                : "error"

        );



if (datos.ok) {

    // GUÍA NUEVA REGISTRADA
    sonidoBeep.currentTime = 0;
    sonidoBeep.play().catch(() => {});

    guiaRegistradaActual = texto;
    foliosVinculadosSesion = [];

    document.getElementById("listaVinculados").textContent =
        "Todavía no has vinculado folios.";

    document.getElementById("mensajeVinculacion").textContent = "";

    document.getElementById("panelVinculacion").style.display = "block";

    document.getElementById("guiaParaVincular").textContent = texto;

    document.getElementById("numeroFolio").value = "";

    actualizarPrefijo();

} else if (datos.duplicada) {

    // GUÍA DUPLICADA
    sonidoDuplicada.currentTime = 0;
    sonidoDuplicada.play().catch(() => {});

    guiaRegistradaActual = texto;

    // Recuperar los folios que ya están vinculados
    foliosVinculadosSesion = Array.isArray(datos.folios)
        ? datos.folios
        : [];

    document.getElementById("panelVinculacion").style.display = "block";

    document.getElementById("guiaParaVincular").textContent = texto;

    document.getElementById("numeroFolio").value = "";

    document.getElementById("mensajeVinculacion").textContent =
        "Guía duplicada. Puedes revisar o corregir sus folios.";

    actualizarPrefijo();

    mostrarFoliosSesion();

} else {

    // OTRO TIPO DE ERROR
    sonidoDuplicada.currentTime = 0;
    sonidoDuplicada.play().catch(() => {});

}

    } catch (error) {

        console.error(
            "========== ERROR =========="
        );

        console.error(error);


        mostrarMensaje(

            "ERROR: " +
            error.message,

            "error"

        );

    }


    /********************************************
     * REINICIAR CONFIRMACIÓN
     ********************************************/

    setTimeout(() => {

        enviando = false;

        ultimaGuia = "";

        ultimaLectura = "";

        lecturasConsecutivas = 0;

    }, 1200);

}


/************************************************
 * ERRORES NORMALES DEL ESCÁNER
 ************************************************/

function errorEscaneo(error) {

    // Los errores normales de búsqueda
    // se ignoran intencionalmente.

}


/************************************************
 * MOSTRAR MENSAJES
 ************************************************/

function mostrarMensaje(
    texto,
    tipo = "ok"
) {

    const mensaje =
        document.getElementById(
            "mensaje"
        );


    if (!mensaje) {

        return;

    }


    mensaje.style.display =
        "block";


    mensaje.className =
        tipo;
    

    mensaje.textContent =
        texto;

}

/************************************************
 * MODULO DE VINCULACION
 ************************************************/

function obtenerPrefijoLocal() {

    const usuario = document
        .getElementById("usuario")
        .value
        .trim()
        .toUpperCase();

    return usuario.substring(0, 3);

}

function actualizarPrefijo() {

    document.getElementById("prefijoFolio").textContent =
        obtenerPrefijoLocal() + "-";

}

async function enviarAccionVinculacion(parametros) {

    const respuesta = await fetch(CONFIG.API_URL, {
        method: "POST",
        body: parametros
    });

    if (!respuesta.ok) {
        throw new Error("Error de comunicación con el servidor.");
    }

    return await respuesta.json();

}

async function vincularFolio() {

    const numero = document
        .getElementById("numeroFolio")
        .value
        .trim();

    const mensaje = document.getElementById("mensajeVinculacion");

    if (!guiaRegistradaActual) {
        mensaje.textContent = "Primero debes registrar una guía.";
        return;
    }

    if (!/^[1-9]\d*$/.test(numero)) {
        mensaje.textContent = "Escribe un número de folio válido.";
        return;
    }

    const parametros = new URLSearchParams();

    parametros.append("accion", "vincular");
    parametros.append("guia", guiaRegistradaActual);
    parametros.append("usuario", document.getElementById("usuario").value);
    parametros.append("numero", numero);

    const boton = document.getElementById("btnVincular");

    boton.disabled = true;

    try {

        const datos = await enviarAccionVinculacion(parametros);

        mensaje.textContent = datos.mensaje;
        mensaje.style.color = datos.ok ? "#1B5E20" : "#B71C1C";

       if (datos.ok) {

    document.getElementById("numeroFolio").value = "";

    foliosVinculadosSesion.push({
        folio: datos.folio,
        fila: datos.fila
    });

    mostrarFoliosSesion();

}

    } catch (error) {

        mensaje.textContent = error.message;
        mensaje.style.color = "#B71C1C";

    } finally {

        boton.disabled = false;

    }

}

async function consultarVinculaciones() {

    const lista = document.getElementById("listaVinculados");

    if (!guiaRegistradaActual) return;

    const parametros = new URLSearchParams();

    parametros.append("accion", "consultar");
    parametros.append("guia", guiaRegistradaActual);
    parametros.append("usuario", document.getElementById("usuario").value);

    try {

        const datos = await enviarAccionVinculacion(parametros);

        if (!datos.ok) {
            throw new Error(datos.mensaje);
        }

        lista.innerHTML = "";

        if (datos.folios.length === 0) {

            lista.textContent = "Todavía no hay folios vinculados.";
            return;

        }

        datos.folios.forEach(item => {

            const contenedor = document.createElement("div");
            contenedor.className = "folio-vinculado";

            const nombre = document.createElement("strong");
            nombre.textContent = item.folio;

            const boton = document.createElement("button");
            boton.className = "btn-desvincular";
            boton.textContent = "Desvincular";

            boton.addEventListener("click", () => {
                desvincularFolio(item.fila);
            });

            contenedor.appendChild(nombre);
            contenedor.appendChild(boton);

            lista.appendChild(contenedor);

        });

    } catch (error) {

        lista.textContent = "Error al consultar: " + error.message;

    }
}
async function desvincularFolio(fila) {

    if (!confirm("¿Deseas desvincular este folio?")) return;

    const parametros = new URLSearchParams();

    parametros.append("accion", "desvincular");
    parametros.append("fila", fila);
    parametros.append("motivo", "Corrección por el vendedor");

    parametros.append(
        "usuario",
        document.getElementById("usuario").value
    );

    parametros.append("guia", guiaRegistradaActual);

    try {

        const datos = await enviarAccionVinculacion(parametros);

        document.getElementById("mensajeVinculacion").textContent =
            datos.mensaje;

        if (datos.ok) {

            foliosVinculadosSesion =
                foliosVinculadosSesion.filter(
                    item => item.fila !== fila
                );

            mostrarFoliosSesion();

        }

    } catch (error) {

        document.getElementById("mensajeVinculacion").textContent =
            error.message;

    }

}
/************************************************
 * MOSTRAR SOLO FOLIOS DE LA SESION ACTUAL
 ************************************************/

function mostrarFoliosSesion() {

    const lista = document.getElementById("listaVinculados");

    lista.innerHTML = "";

    if (foliosVinculadosSesion.length === 0) {
        lista.textContent = "Todavía no has vinculado folios.";
        return;
    }

    foliosVinculadosSesion.forEach(item => {

        const contenedor = document.createElement("div");
        contenedor.className = "folio-vinculado";

        const nombre = document.createElement("strong");
        nombre.textContent = item.folio;

        const boton = document.createElement("button");
        boton.className = "btn-desvincular";
        boton.textContent = "Desvincular";

        boton.addEventListener("click", () => {
            desvincularFolio(item.fila);
        });

        contenedor.appendChild(nombre);
        contenedor.appendChild(boton);

        lista.appendChild(contenedor);

    });

}


/************************************************
 * FINALIZAR VINCULACION
 ************************************************/

function finalizarVinculacion() {

    guiaRegistradaActual = "";

    foliosVinculadosSesion = [];

    document.getElementById("panelVinculacion").style.display = "none";

    document.getElementById("guiaParaVincular").textContent = "";

    document.getElementById("numeroFolio").value = "";

    document.getElementById("mensajeVinculacion").textContent = "";

    document.getElementById("listaVinculados").innerHTML = "";

}
