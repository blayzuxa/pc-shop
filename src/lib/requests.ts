import { products, formatCatalogPrice, type ProductFamily, type ProductVariant } from '../data/products';
import { gameGuides } from '../data/game-guides';
import { buildPath, realBuilds, siteUrl } from './portfolio';

export function modelRequest(product: ProductFamily, variant: ProductVariant) {
  const { platform, price, cpu, gpu, memory, storage, motherboard, cooling, powerSupply, chassis } = variant;
  const key = product.slug + '-' + platform.toLowerCase();
  const path = '/' + product.slug + '.html#platform-' + platform.toLowerCase();
  const details = [
    product.name + ' · ' + platform + ' (' + key + ')',
    [cpu, gpu, memory, storage, motherboard, cooling, powerSupply, chassis].join(' / '),
    'Ориентировочная цена: ' + formatCatalogPrice(price),
    siteUrl + path,
  ].join('\n');
  const message = 'Здравствуйте! Хочу уточнить цену и комплектацию.\n' + details;
  return {
    key, path, details, platform, budget: price,
    quote: 'https://t.me/Scout_PC?text=' + encodeURIComponent(message),
    customize: '/sborka-pk-krasnodar.html?selection=' + key + '#build',
  };
}

const models = products.flatMap(product => product.variants.map(v => modelRequest(product, v)));

// Only known codes can supply text or defaults. Never treat a URL parameter as a price.
export const requestPresets = [
  { key: 'under-100000', budget: 100000, details: 'Подбор ПК до 100 000 ₽' },
  ...models.map(({ key, details, platform, budget }) => ({ key, details, platform, budget })),
  ...realBuilds.map(build => ({
    key: build.slug,
    platform: /^Intel/.test(build.cpu) ? 'Intel' : /Ryzen|AMD/.test(build.cpu) ? 'AMD' : '',
    requireBudget: true,
    details: ['Пример из портфолио: ' + build.slug, build.cpu + ' / ' + build.gpu,
      siteUrl + buildPath(build.slug)].join('\n'),
  })),
  ...gameGuides.map(game => ({ key: 'game-' + game.slug, goal: 'Игры', details: 'Игра: ' + game.name })),
];

export function renderModelLinks(html: string) {
  return html.replace(/{{(quote|path|key):([a-z-]+)}}/g, (_, field: 'quote' | 'path' | 'key', key) => {
    const model = models.find(entry => entry.key === key);
    if (!model) throw new Error('Unknown model: ' + key);
    return model[field];
  });
}
