const toRad = degrees => degrees * Math.PI / 180;
export const ROUNDS = 5;
export const MAX_POINTS = 5000;
export function distanceKm([lon1, lat1], [lon2, lat2]) {
  const a = Math.sin(toRad(lat2-lat1)/2)**2 + Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(toRad(lon2-lon1)/2)**2;
  return 12742.0176 * Math.asin(Math.sqrt(Math.min(1, Math.max(0,a))));
}
export function pointsFor(km) { return Math.round(MAX_POINTS * Math.exp(-Math.max(0, km-0.1)/2000)); }
export function shuffled(input, random = Math.random) {
  const a=[...input];
  for (let i=a.length-1;i>0;i--) { const j=Math.floor(random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
  return a;
}
export function roundDeck(locations, random = Math.random) {
  const groups = new Map();
  for (const item of shuffled(locations, random)) {
    const region = item.label.split(',').at(-1).trim();
    if (!groups.has(region)) groups.set(region, []);
    groups.get(region).push(item);
  }
  const order=shuffled(groups.keys(), random);
  const deck=[];
  while (order.some(group=>groups.get(group).length)) {
    for (const group of order) if(groups.get(group).length) deck.push(groups.get(group).shift());
  }
  return deck;
}
