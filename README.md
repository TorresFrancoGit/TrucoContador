# Truco Contador

Aplicación web instalable (PWA) para anotar puntos del **Truco Argentino** hasta **30 puntos (15 malas y 15 buenas)** o **15 puntos**, inspirada en la estética de mesa criolla y fósforos de *Truco Blyts*.

## Características

- **Hasta 30 puntos (15 malas + 15 buenas)** y selector rápido **15 / 30**.
- **Doble interacción:**
  - **Táctil sobre el paño:** tocar suma `+1`, deslizar hacia arriba (`↑`) suma `+1` y deslizar hacia abajo (`↓`) resta `−1`, con onda táctil, vibración y sonido de fósforos sintetizado.
  - **Botones estáticos (`−` y `+`):** barra fija inferior siempre visible para cada equipo.
- **Cuadraditos de 5 fósforos** en SVG artesanal, nombres de equipos editables, deshacer (`Ctrl+Z` o botón `↩`), contador de partidos ganados (*chicos*), confirmación en reinicio o cambio de modo y soporte **Wake Lock**.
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

