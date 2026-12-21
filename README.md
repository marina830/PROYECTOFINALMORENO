# COTAMAR · Cotizador de viajes

Cotizador web de paquetes de viaje: elegís destino, fechas y cantidad de personas y calcula el precio en dólares y en pesos, con IVA y tasas.

**Sitio publicado:** https://marina830.github.io/PROYECTOFINALMORENO/

Proyecto final del curso de JavaScript de Coderhouse.

## Qué hace

- Carga destinos y configuración desde archivos JSON con `fetch`.
- Calendario en formato dd/mm/aaaa (Flatpickr) que no deja elegir fechas pasadas.
- Valida que el viaje dure entre 5 y 30 días.
- Calcula subtotal, IVA, tasas y total; los menores pagan la mitad.
- Recuerda la última cotización con `localStorage`.
- Mensajes con SweetAlert2 en lugar de `alert`.
- Menú adaptable a celular con "¿Quiénes somos?" y formulario de reintegro.

## Tecnologías

HTML, CSS, JavaScript (clases, arrays, funciones asíncronas), SweetAlert2 y Flatpickr.

## Cómo verlo en tu computadora

Como usa `fetch`, hay que abrirlo con un servidor local, por ejemplo la extensión Live Server de VS Code, o:

```bash
npx serve .
```

## Configuración

Precios, días mínimos y máximos, impuestos y cotización del dólar están en `data/config.json` y `data/destinos.json`.

## Autora

Marina Moreno, Córdoba, Argentina.
