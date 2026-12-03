import type { ProductFamily, ProductVariant } from './products';

// Rounded averages from the Tweakers GPU benchmark tables, not ScoutPC measurements.
const games = ['Cyberpunk 2077', 'F1 25', 'DOOM: The Dark Ages'];
const presets = ['Ultra', 'Ultra', 'Nightmare'];
const source = 'https://tweakers.net/best-buy-guide/videokaarten/benchmarks';
const estimates: Record<string, { resolution: string; fps: [number, number, number] }> = {
  'scout-start': { resolution: '1080p', fps: [84, 123, 59] },
  'scout-gamer': { resolution: '1080p', fps: [111, 155, 81] },
  'scout-pro': { resolution: '1440p', fps: [106, 178, 78] },
  'scout-elite': { resolution: '1440p', fps: [130, 221, 98] },
};

export function catalogFpsBlock(slug: ProductFamily['slug'], platform: ProductVariant['platform']) {
  const { resolution, fps } = estimates[slug];
  const rows = games.map((game, i) => `<li><span>${game} <small>· ${presets[i]}</small></span><strong>≈${fps[i]} FPS</strong></li>`).join('');
  const memoryNote = slug === 'scout-gamer' && platform === 'AMD'
    ? ' В версии 1×16 ГБ результат может быть ниже.' : '';
  return `<section class="catalog-fps" aria-label="Примерный FPS в играх"><p class="catalog-fps-title">Примерный FPS · ${resolution}</p><ul>${rows}</ul><p class="catalog-fps-source">Внешний <a href="${source}" target="_blank" rel="noopener">тест видеокарты</a>, не замер этой сборки.${memoryNote}</p></section>`;
}
