export interface ProductVariant {
  platform: 'AMD' | 'Intel';
  cpu: string;
  price: number;
  gpu: string;
  memory: string;
  cooling: string;
  motherboard: string;
  storage: string;
  averageFps: number;
  powerSupply: string;
  chassis: string;
  image: string;
  image480: string;
}

export interface ProductFamily {
  slug: string;
  name: string;
  icon: string;
  tagline: string;
  resolution: string;
  summary: string;
  bestFor: string[];
  variants: ProductVariant[];
  guideSlugs: string[];
  relatedBuild?: string;
}

export const shortCpu = (cpu: string) => cpu.replace(/^(AMD|Intel)\s+/, '');
export const shortGpu = (gpu: string) => gpu.replace(/^GeForce\s+/, '');

export const products: ProductFamily[] = [
  {
    slug: 'scout-start', name: 'Scout Start', icon: '🎮', tagline: 'Первый игровой ПК без переплаты',
    resolution: 'Full HD, киберспортивные игры',
    summary: 'Базовая игровая серия для CS2, Dota 2, Valorant, Fortnite и повседневных задач. Конфигурация рассчитана на стабильный Full HD и дальнейший точечный апгрейд.',
    bestFor: ['CS2, Dota 2 и Valorant', 'Учёба и повседневные задачи', 'Первый игровой компьютер', 'Бюджетный вход в Full HD'],
    guideSlugs: ['cs2'],
    variants: [
      { platform: 'Intel', price: 105000, cpu: 'Intel Core i3-12100F', gpu: 'GeForce RTX 5050', memory: '16 ГБ (2×8) DDR4 3200 МГц', cooling: 'ID-Cooling SE-903-XT', motherboard: 'Gigabyte H610M K DDR4', storage: 'Apacer 512 ГБ M.2', powerSupply: '1stPlayer ACK 650W', chassis: 'Cougar MX600 Mini', averageFps: 98, image: '/images/optimized/pc1-960.webp', image480: '/images/optimized/pc1-480.webp' },
      { platform: 'AMD', price: 108000, cpu: 'AMD Ryzen 5 5500', gpu: 'GeForce RTX 5050', memory: '16 ГБ (2×8) DDR4 3200 МГц', cooling: 'ID-Cooling SE-903-XT', motherboard: 'Gigabyte B550M Aorus DDR4', storage: 'Apacer 512 ГБ M.2', powerSupply: '1stPlayer ACK 650W', chassis: 'Cougar MX600 Mini', averageFps: 97, image: '/images/optimized/pc5-960.webp', image480: '/images/optimized/pc5-480.webp' },
    ],
  },
  {
    slug: 'scout-gamer', name: 'Scout Gamer', icon: '⚔', tagline: 'Универсальный игровой ПК для 1080p Ultra',
    resolution: 'Full HD, высокие и ультра-настройки',
    summary: 'Сбалансированная серия для современных игр в Full HD, высокого FPS и комфортной многозадачности. Подходит большинству игроков, которым нужен запас производительности без перехода в дорогой топовый сегмент.',
    bestFor: ['Современные игры в 1080p', 'Высокие и ультра-настройки', 'Мониторы с высокой частотой', 'Игры, общение и запись контента'],
    guideSlugs: ['cs2', 'gta-5-rp'],
    relatedBuild: '12400f-rtx-5060',
    variants: [
      { platform: 'Intel', price: 145000, cpu: 'Intel Core i5-12600KF', gpu: 'GeForce RTX 5060', memory: '32 ГБ (2×16) DDR4 3200 МГц', cooling: 'ID-Cooling A620', motherboard: 'MSI B760M Gaming Plus WiFi DDR4', storage: 'Kingston NV3 1 ТБ M.2', powerSupply: '1stPlayer ACK 650W', chassis: 'Cougar MX600 Mini', averageFps: 127, image: '/images/optimized/pc2-960.webp', image480: '/images/optimized/pc2-480.webp' },
      { platform: 'AMD', price: 145000, cpu: 'AMD Ryzen 5 7500F', gpu: 'GeForce RTX 5060', memory: '16 ГБ (2×8) DDR5 5600 МГц', cooling: 'DeepCool AG400', motherboard: 'Gigabyte B650M Gaming WiFi', storage: 'Kingston NV3 1 ТБ M.2', powerSupply: '1stPlayer ACK 650W', chassis: 'Zalman M4', averageFps: 133, image: '/images/optimized/pc6-960.webp', image480: '/images/optimized/pc6-480.webp' },
    ],
  },
  {
    slug: 'scout-pro', name: 'Scout Pro', icon: '🔥', tagline: 'Высокий FPS в 1440p',
    resolution: '1440p, высокие настройки и высокий FPS',
    summary: 'Производительная серия для требовательных игр в 1440p, стриминга и тяжёлой многозадачности. Видеокарта RTX 5060 Ti 16 ГБ и современная платформа дают заметный запас под новые проекты.',
    bestFor: ['Игры в 1440p', 'Высокочастотные мониторы', 'Стриминг и запись', 'Монтаж и тяжёлая многозадачность'],
    guideSlugs: ['rust', 'cyberpunk-2077'],
    variants: [
      { platform: 'Intel', price: 197000, cpu: 'Intel Core Ultra 5 250K Plus', gpu: 'GeForce RTX 5060 Ti 16GB', memory: '16 ГБ (2×8) DDR5', cooling: 'ID-Cooling A620', motherboard: 'MSI B860-P WiFi', storage: 'Kingston NV3 1 ТБ M.2', powerSupply: 'PCCooler YK750', chassis: 'Cougar MX160', averageFps: 152, image: '/images/optimized/pc3-960.webp', image480: '/images/optimized/pc3-480.webp' },
      { platform: 'AMD', price: 192000, cpu: 'AMD Ryzen 5 7500F', gpu: 'GeForce RTX 5060 Ti 16GB', memory: '16 ГБ (2×8) DDR5', cooling: 'ID-Cooling A620', motherboard: 'MSI B850-S WiFi', storage: 'Kingston NV3 1 ТБ M.2', powerSupply: 'PCCooler YK750', chassis: 'Cougar MX160', averageFps: 149, image: '/images/optimized/pc7-960-v2.webp', image480: '/images/optimized/pc7-480.webp' },
    ],
  },
  {
    slug: 'scout-elite', name: 'Scout Elite', icon: '👑', tagline: 'Максимальная игровая производительность',
    resolution: '1440p Ultra и 4K',
    summary: 'Флагманская серия ScoutPC для максимальных настроек, 4K, стриминга, рендера и профессиональных задач. Конфигурация строится вокруг RTX 5070 Ti 16GB и мощных современных процессоров.',
    bestFor: ['1440p Ultra и 4K', 'Стриминг без компромиссов', 'Рендер и монтаж', 'Максимальный запас производительности'],
    guideSlugs: ['rust', 'cyberpunk-2077'],
    relatedBuild: '9800x3d-rtx-5070-ti',
    variants: [
      { platform: 'Intel', price: 305000, cpu: 'Intel Core Ultra 5 250K Plus', gpu: 'GeForce RTX 5070 Ti', memory: '32 ГБ (2×16) DDR5', cooling: 'ID-Cooling FX240 (СЖО)', motherboard: 'MSI B860-P WiFi', storage: 'Kingston NV3 1 ТБ M.2', powerSupply: 'DeepCool PQ850G', chassis: 'Cougar MX160', averageFps: 196, image: '/images/optimized/pc4-960.webp', image480: '/images/optimized/pc4-480.webp' },
      { platform: 'AMD', price: 317000, cpu: 'AMD Ryzen 7 7800X3D', gpu: 'GeForce RTX 5070 Ti', memory: '32 ГБ (2×16) DDR5', cooling: 'ID-Cooling FX240 (СЖО)', motherboard: 'MSI B850-S WiFi', storage: 'Kingston NV3 1 ТБ M.2', powerSupply: 'DeepCool PQ850G', chassis: 'Cougar MX160', averageFps: 218, image: '/images/optimized/pc8-960.webp', image480: '/images/optimized/pc8-480.webp' },
    ],
  },
];

export const formatCatalogPrice = (price: number) => `${price.toLocaleString('ru-RU')} ₽`;
export const familyStartingPrice = (product: ProductFamily) => Math.min(...product.variants.map(({ price }) => price));

export function renderCatalogPrices(html: string) {
  return html.replace(/<!-- scoutpc:price (scout-[a-z]+)(?: (amd|intel))? -->/g, (_, slug, platform) => {
    const product = products.find((item) => item.slug === slug);
    const variant = product?.variants.find((item) => item.platform.toLowerCase() === platform);
    if (!product || (platform && !variant)) throw new Error(`Invalid catalog price slot: ${slug} ${platform ?? ''}`);
    const value = formatCatalogPrice(variant?.price ?? familyStartingPrice(product));
    return variant ? value : `от ${value}`;
  });
}
