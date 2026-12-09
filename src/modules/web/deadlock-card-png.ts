import { Resvg } from '@resvg/resvg-js';

/**
 * Рендерит векторную визитку `1200×630` в растровый PNG для OpenGraph (`og:image`)
 * и вложений Discord (Discord не отображает `image/svg+xml` в embed-превью).
 * В Docker-образе (`node:24-alpine`) шрифты кириллицы даёт пакет `font-dejavu`.
 */
export function renderSvgToPng(svg: string, width = 1200): Buffer {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: {
      loadSystemFonts: true,
      defaultFontFamily: 'DejaVu Sans',
      sansSerifFamily: 'DejaVu Sans',
      monospaceFamily: 'DejaVu Sans Mono',
    },
  });
  return Buffer.from(resvg.render().asPng());
}
