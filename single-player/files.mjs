// Runtime files shared by the standalone game and the co-op site’s solo link.
export const soloFiles = [
  'assets/fonts/nunito.woff2', 'assets/fonts/OFL.txt',
  ...['village', 'title', 'elf', 'poses', 'stations', 'sprites', 'workshop'].map(name => 'assets/' + name + '.webp'),
  'single-player/style.css',
  ...['main', 'app', 'guidance', 'round', 'practice', 'board', 'rhythm/index', 'rhythm/timeline', 'rhythm/landmarks'].map(name => 'single-player/' + name + '.mjs'),
  ...['rules', 'warehouse', 'dispatch', 'full'].map(name => 'shared/' + name + '.mjs'),
  ...['ensemble', 'full', 'kit', 'orchestra', 'phrases', 'player', 'render', 'score', 'timing', 'variations', 'wave']
    .map(name => 'music/' + name + '.mjs'),
]
