// Colours sampled from the reference picture, plus a handful of accents.
export const PAL = [
  '#0f100d','#1d1e19','#26241e','#302a20','#3e3829','#47402d','#56492f','#70623f',
  '#8f7b49','#a4966c','#c4b586','#ddd0a0','#f3ebc4',
  '#292922','#373529','#484835','#4f4e3a','#625b3e','#757050','#817d5b','#958a65',
  '#2b3024','#383b2a','#4d5638','#6b7a48','#93a860',            // greens
  '#4a2b20','#7a3d26','#b5562c','#e8873a','#ffc266',            // rust / orange
  '#3a1a1c','#6e2a2c','#b04a48','#e07a6a',                      // reds
  '#2a3f46','#4f7f8c','#8fc4c4',                                // blues
  '#ffe98a','#8a5a3a','#c89a72',                                // glow, skin
];
export const hex = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16));
