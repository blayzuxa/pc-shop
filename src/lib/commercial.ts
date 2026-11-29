import { realBuilds, type RealBuild } from './portfolio';

export const commercialPaths = {
  budget: '/igrovoy-pk-do-100000.html',
  testing: '/testirovanie-pk.html',
  delivery: '/dostavka-i-oplata.html',
  warranty: '/garantiya.html',
  about: '/o-kompanii.html',
};

export const catalogPath = '/igrovye-kompyutery-krasnodar.html';
export const contactTelegram = 'https://t.me/Scout_PC';

export function getBuild(slug: string): RealBuild {
  const build = realBuilds.find(item => item.slug === slug);
  if (!build) throw new Error(`Unknown portfolio build: ${slug}`);
  return build;
}
