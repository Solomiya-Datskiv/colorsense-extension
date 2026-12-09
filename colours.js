const NAMES = [
  ['Black',0,0,0],['White',255,255,255],['Grey',128,128,128],['Light grey',200,200,200],
  ['Dark grey',64,64,64],['Red',220,30,40],['Dark red',139,0,0],['Maroon',128,0,32],
  ['Pink',255,150,180],['Salmon',250,128,114],['Orange',255,140,0],['Brown',120,70,30],
  ['Beige',225,205,170],['Yellow',255,230,0],['Gold',212,175,55],['Olive',128,128,0],
  ['Lime',120,230,40],['Green',34,160,60],['Dark green',0,90,40],['Mint',170,235,200],
  ['Teal',0,128,128],['Cyan',0,200,230],['Sky blue',135,206,235],['Blue',30,90,220],
  ['Navy',0,0,128],['Purple',128,0,128],['Violet',150,90,220],['Lavender',200,180,240],
  ['Magenta',220,0,200],['Light yellow',255,250,170]
];
const toHex = rgb => '#' + rgb.map(n => Math.round(n).toString(16).padStart(2, '0')).join('').toUpperCase();
function nearestName(rgb) {
  let best = '', bestDist = Infinity;
  for (const [name, r, g, b] of NAMES) {
    const d = (rgb[0]-r)**2 + (rgb[1]-g)**2 + (rgb[2]-b)**2;
    if (d < bestDist) { bestDist = d; best = name; }
  }
  return best;
}