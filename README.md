# NEXO ERP

**Software de gestión empresarial local para pequeñas empresas.**

NEXO ERP es un prototipo comunitario en español, orientado inicialmente a las necesidades de pequeños comercios de República Dominicana. Reúne operaciones administrativas en una interfaz que funciona en el navegador sin servidor de aplicaciones ni cuenta de usuario.

> Estado: **v0.1.0 — prototipo experimental**. No es un sistema fiscal certificado ni debe utilizarse para operaciones fiscales reales. Usa datos ficticios para evaluar la aplicación.

## Funciones actuales

- Gestión de varias empresas, con datos separados dentro de un navegador.
- Inventario de productos, costos, precios y alertas por existencias bajas.
- Compras que actualizan las existencias.
- Gastos y presupuestos con resumen de ejecución.
- Directorios de clientes y proveedores.
- Cotizaciones y documentos comerciales de un producto, con impuestos configurables.
- Emisión comercial que descuenta existencias y conversión de cotizaciones.
- Impresión a PDF a través del navegador.
- Exportación de un respaldo JSON y panel de reportes básicos.

## Comenzar

No se requiere compilar el frontend. Descarga el repositorio y ejecuta lo siguiente desde su carpeta:

```sh
python3 -m http.server 8080
```

Abre [http://localhost:8080](http://localhost:8080). También puedes abrir `index.html` directamente, aunque el comportamiento del almacenamiento local para archivos puede variar entre navegadores.

La empresa de demostración viene con datos ficticios. Para probar con un registro limpio, ve a **Empresas → Nueva empresa** y crea una empresa de prueba.

## Datos y limitaciones

La aplicación persiste datos exclusivamente en el almacenamiento local del navegador (`localStorage`). No hay sincronización, cuentas de usuario, permisos por rol, recuperación automática, cifrado de base de datos ni colaboración concurrente. El respaldo JSON se exporta manualmente; la restauración desde la interfaz está pendiente. No publiques respaldos, RNC reales, registros de clientes ni credenciales.

Las facturas actuales están identificadas como documentos comerciales **no fiscales**; no implementan NCF/e-CF ni integración con autoridades tributarias. El porcentaje de impuesto editable no constituye asesoramiento fiscal. Los cálculos y reportes son demostrativos, no contabilidad oficial. No hay garantía de recuperación de los datos si se borra el almacenamiento del navegador.

## Desarrollo

```sh
npm test

# Pruebas opcionales en navegador
npm install
npx playwright install chromium
npm run test:browser
```

El frontend no usa dependencias en tiempo de ejecución. Las pruebas de lógica se ejecutan con Node.js sin instalar paquetes; Playwright se usa para las pruebas opcionales en un navegador real. Consulta [CONTRIBUTING.md](CONTRIBUTING.md) y la [hoja de ruta](docs/ROADMAP.md).

## Alcance e impacto

El proyecto busca reducir la barrera de entrada a herramientas de inventario y administración para pequeños negocios hispanohablantes, especialmente aquellos que prefieren trabajar sin instalar un sistema empresarial pesado. Es una iniciativa temprana: no se reivindican cifras de usuarios, descargas ni dependencias de terceros sin evidencia.

## English

NEXO ERP is an early-stage, Spanish-first, local browser-based business management prototype for small businesses, initially focused on the Dominican Republic. It covers inventory, purchases, expenses, budgets, customer and supplier records, quotations, and non-fiscal commercial documents.

Run `python3 -m http.server 8080` from the project directory, then visit `http://localhost:8080`. Data stays in the current browser. This is not a production-ready accounting or fiscal invoicing system, and it does not currently support cloud synchronization or backup restoration. The project welcomes reproducible bug reports, documentation contributions, and proposals from the community once published.

See [CONTRIBUTING.md](CONTRIBUTING.md) for development and [docs/ROADMAP.md](docs/ROADMAP.md) for planned work.
