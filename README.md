# GrafiQuote Studio — Sistema de Presupuestos y Gestión Gráfica (PWA)

Aplicación web progresiva (PWA) diseñada con estética **Windows 11 Fluent Design** para estudios de diseño gráfico, talleres de impresión láser digital (hasta formato A3 / SRA3+) y corte en plotter de vinilo en Argentina.

Funciona **100% offline** utilizando **IndexedDB (Dexie.js)** en el navegador y puede instalarse como aplicación de escritorio nativa en **Windows 11** desde Microsoft Edge o Google Chrome.

---

## Funcionalidades principales

1. **Presupuestador Mixto Unificado**
   - Combina ítems de **Diseño Gráfico**, **Impresión Láser** y **Plotter de Corte** en un mismo presupuesto.
   - **Selector Global Consumidor Final vs. Gremio:** recalcula automáticamente todos los precios de venta, descuentos y márgenes según el perfil seleccionado.
   - **Panel Interno de Rentabilidad:** visible solo para el operador, calcula en tiempo real Costo Real de Producción, Precio de Venta, Ganancia Neta (`$`) y Margen Bruto (`%`).
   - **Cotización Multi-Escala:** permite cotizar hasta 3 cantidades alternativas por ítem en impresión láser y plotter.

2. **Módulo de Diseño Gráfico Digital y Editorial**
   - Catálogo precargado editable por categorías (*Identidad Visual*, *Música y Eventos*, *Editorial y Packaging*, *Comunicación Digital*).
   - Modalidad **Tarifa Base Fija** o **Por Horas**, multiplicador de complejidad (*Básico*, *Estándar*, *Complejo*), propuestas incluidas, rondas de correcciones, recargo por archivos editables y tarifa Express.

3. **Módulo de Impresión Láser (hasta SRA3+) e Imposición Matemática**
   - Motor `impositionEngine.ts` con evaluación de orientación vertical, horizontal e híbrida guillotinable (con bloqueo opcional por sentido de fibra), márgenes de pinza, separación entre piezas y pliegos de demasía.
   - Previsualización SVG a escala en tiempo real del pliego impuesto.
   - Conteo automático de clics (regla de doble clic si supera A4), modos `4/0`, `4/1`, `4/4`, `1/0`, `1/1`, descuentos escalonados por cantidad de pliegos y terminaciones (guillotinado, laminado, trazado, despuntado, perforado, anillado, abrochado).

4. **Módulo de Plotter de Corte (Vinilos)**
   - Motor `plotterEngine.ts` para cálculo por **Metro Lineal Directo** (con arrastre de rodillos y mínimo facturable) o por **Tamaño y Cantidad de Elementos** sobre ancho útil de bobina.
   - Pelado/despuntillado, papel transfer posicionador y servicio de colocación.

5. **Asistente de IA para Pedidos (Gemini 2.5 Flash)**
   - Analiza conversaciones pegadas de WhatsApp o correos electrónicos mediante la API REST de Google Gemini.
   - La API Key se guarda exclusivamente en el `localStorage` del navegador (nunca se incluye en el código fuente).
   - Detecta cliente, perfil sugerido, ítems técnicos y datos faltantes para volcar al presupuesto o copiar una consulta cordial.

6. **Salidas, Tarifarios, Respaldo e Historial**
   - **Exportación a PDF Editorial** descargable y versión imprimible con numeración correlativa (`PRES-2026-0001`), seña y datos bancarios (Alias / CBU / CUIT).
   - **Copiado para WhatsApp** con formato nativo (`*negritas*`, `_cursivas_`).
   - **Orden de Trabajo Interna (Hoja de Taller)** sin precios para presupuestos aprobados, incluyendo diagrama de corte y sustrato exacto.
   - **Actualización Masiva de Precios** por categoría con redondeo comercial (`$100`, `$500`, `$1.000`).
   - **Exportación e Importación JSON** completa de la base de datos IndexedDB.

---

## Instalación en Windows 11 y Despliegue en GitHub Pages

### Despliegue automático en GitHub Pages
1. Subí este repositorio a GitHub en la rama `main`.
2. En el repositorio, ingresá a **Settings → Pages** y seleccioná **Source: GitHub Actions**.
3. El flujo `.github/workflows/deploy.yml` compilará automáticamente la aplicación con `base: './'` y la publicará en `https://tu-usuario.github.io/tu-repositorio/`.

### Instalación como App de Escritorio en Windows 11
1. Abrí la URL publicada en **Microsoft Edge** o **Google Chrome**.
2. Hacé clic en el botón **"Instalar aplicación"** dentro de la barra superior de GrafiQuote Studio (o en el ícono de instalación en la barra de direcciones).
3. La aplicación quedará instalada en el Menú Inicio y la barra de tareas de Windows 11 funcionando de forma autónoma y sin conexión.

---

## Desarrollo local

```bash
npm install
npm run dev
```

Para compilar la versión de producción:

```bash
npm run build
```
