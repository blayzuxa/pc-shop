import builds from '../data/real-builds.json';

export const siteUrl = 'https://scoutpc.ru';
export const portfolioPath = '/sborki.html';
export const orderPath = '/sborka-pk-krasnodar.html#build';
export const realBuilds = builds;

export type RealBuild = (typeof realBuilds)[number];
export type PortfolioImage = RealBuild['images']['cover'];
export type Breadcrumb = { name: string; path: string };

export const homeCrumb = { name: 'Главная', path: '/' };
export const portfolioCrumb = { name: 'Реальные сборки', path: portfolioPath };

export const buildPath = (slug: string) => `/sborki/${slug}.html`;
export const gamePath = (slug: string) => `/kompyutery-dlya-igr/${slug}.html`;
export const buildName = (build: RealBuild) => `${build.cpu} и ${build.gpu}`;

const numberFormat = new Intl.NumberFormat('ru-RU');
const dateFormat = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
export const formatNumber = (value: number) => numberFormat.format(value);
export const formatDate = (value: string) => dateFormat.format(new Date(value));
