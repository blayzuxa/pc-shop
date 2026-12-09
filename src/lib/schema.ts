export const scoutPcBusiness = {
  '@type': 'ComputerStore',
  '@id': 'https://scoutpc.ru/#localbusiness',
  name: 'ScoutPC',
  legalName: 'ИП Бровкин Игорь Юрьевич',
  taxID: '010517235460',
  identifier: { '@type': 'PropertyValue', propertyID: 'ОГРНИП', value: '320010500022017' },
  url: 'https://scoutpc.ru/',
  description: 'Сборка игровых ПК на заказ, модульный ремонт, диагностика, апгрейд, обслуживание и выкуп компьютеров в Краснодаре.',
  image: 'https://scoutpc.ru/images/optimized/pc7-960-v2.webp',
  logo: 'https://scoutpc.ru/images/optimized/logo-circle-96.webp',
  telephone: '+79531171331',
  areaServed: [
    { '@type': 'City', name: 'Краснодар' },
    { '@type': 'Country', name: 'Россия' },
  ],
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'ул. Селезнёва, 136',
    addressLocality: 'Краснодар',
    addressRegion: 'Краснодарский край',
    addressCountry: 'RU',
  },
  openingHoursSpecification: {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
      .map(day => `https://schema.org/${day}`),
    opens: '10:00',
    closes: '18:00',
  },
  sameAs: [
    'https://t.me/ScoutPC',
    'https://www.tiktok.com/@scout.pc',
    'https://www.avito.ru/brands/i206808792',
    'https://max.ru/u/f9LHodD0cOIuoMR9phsGgwJ1QB78M0ViDnirwxwIU5k4H0yjtoX9dd6Qr1Y',
  ],
  hasMap: 'https://yandex.ru/maps/org/scout_pc/11574117534/',
};

interface FaqItem {
  question: string;
  answer: string;
}

interface ServiceSchemaOptions {
  name: string;
  serviceType: string;
  description: string;
  url: string;
  breadcrumbName: string;
  faqs: FaqItem[];
}

export function buildServiceSchema(options: ServiceSchemaOptions) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      scoutPcBusiness,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Главная', item: 'https://scoutpc.ru/' },
          { '@type': 'ListItem', position: 2, name: options.breadcrumbName, item: options.url },
        ],
      },
      {
        '@type': 'Service',
        '@id': `${options.url}#service`,
        name: options.name,
        serviceType: options.serviceType,
        description: options.description,
        provider: { '@id': scoutPcBusiness['@id'] },
        areaServed: { '@type': 'City', name: 'Краснодар' },
        url: options.url,
      },
      {
        '@type': 'FAQPage',
        mainEntity: options.faqs.map(({ question, answer }) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
      },
    ],
  };
}
