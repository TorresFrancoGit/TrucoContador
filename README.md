# Truco Contador

Aplicación web instalable (PWA) para anotar puntos del **Truco Argentino** hasta **30 puntos (15 malas y 15 buenas)** o **15 puntos**, inspirada en la estética de mesa criolla y fósforos de *Truco Blyts*.

## Características

- **Hasta 30 puntos (15 malas + 15 buenas)** y selector rápido **15 / 30**.
- **Doble interacción:**
  - **Táctil sobre el paño:** tocar suma `+1`, deslizar hacia arriba (`↑`) suma `+1` y deslizar hacia abajo (`↓`) resta `−1`, con onda táctil, vibración y sonido de fósforos sintetizado.
  - **Botones estáticos (`−` y `+`) y accesos rápidos (`+2` / `+3`):** barra fija inferior para sumar 1, 2 o 3 tantos (truco, envido, flor) y restar sin depender de gestos.
- **Cuadraditos de 5 fósforos** en SVG artesanal, nombres de equipos editables, deshacer jugada completa (`Ctrl+Z` o botón `↩`), **Modo Pica-Pica (6 jugadores)** con aviso entre 5 y 25 puntos, historial de partidas con estadísticas, tarjeta resumen compartible en PNG para WhatsApp, confirmación en reinicio o cambio de modo y soporte **Wake Lock**.
- **3 estilos de mesa:** Paño Verde, Paño Azul y Madera.
- **PWA 100% offline:** instalable en Android, iOS y escritorio.

## Desarrollo

```bash
npm install
npm run dev
npm run build
```

## Licencia

Distribuido bajo la licencia [MIT](./LICENSE).

