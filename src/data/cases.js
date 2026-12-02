import { caseDrops } from './skins';

function getDropNames(caseKey) {
  return Object.values(caseDrops[caseKey]).flat();
}

export const cases = [
  {
    id: 'prisma',
    name: 'Prisma Case',
    subtitle: 'Кейс «Призма» · 2019',
    price: 12,
    theme: 'purple',
    tag: 'PRISMA COLLECTION',
    image: '/images/prisma-case.png',
    drops: getDropNames('prisma')
  },
  {
    id: 'chroma2',
    name: 'Chroma 2 Case',
    subtitle: 'Кейс «Хрома 2» · 2015',
    price: 25,
    theme: 'blue',
    tag: 'CHROMA 2 COLLECTION',
    image: '/images/chroma-2-case.png',
    drops: getDropNames('chroma2')
  },
  {
    id: 'revolution',
    name: 'Revolution Case',
    subtitle: 'Кейс «Революция» · 2023',
    price: 18,
    theme: 'red',
    tag: 'REVOLUTION COLLECTION',
    image: '/images/revolution-case.png',
    drops: getDropNames('revolution')
  },
  {
    id: 'gamma',
    name: 'Gamma Case',
    subtitle: 'Кейс «Гамма» · 2016',
    price: 35,
    theme: 'green',
    tag: 'GAMMA COLLECTION',
    image: '/images/gamma-case.png',
    drops: getDropNames('gamma')
  }
];
