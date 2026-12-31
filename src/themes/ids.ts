/**
 * The names that appear in addresses. Kept free of imports so the build can
 * read it to write a page per address; a unit test keeps it in step with WORLDS.
 */
export const LEVEL_COUNT = 8;

export const WORLD_GAMES: Record<string, string[]> = {
  countries: ['flag-match', 'flag-memory', 'flag-painter', 'map-explorer', 'capital-quiz', 'flag-continent', 'flag-explore', 'capital-join', 'flag-run', 'flag-catch', 'capital-rocket'],
  animals: ['animal-explore', 'animal-home', 'animal-feed', 'animal-match', 'animal-memory', 'animal-guess', 'animal-catch', 'animal-fly'],
  hijaiyah: ['hijaiyah-verse', 'hijaiyah-tajwid', 'hijaiyah-read', 'hijaiyah-write', 'hijaiyah-match', 'hijaiyah-memory', 'hijaiyah-catch', 'hijaiyah-fly', 'hijaiyah-arrange'],
  math: ['math-run', 'math-join', 'math-write', 'math-build', 'math-line', 'math-sort', 'math-count', 'math-sum', 'math-memory', 'math-catch', 'math-fly'],
  space: ['space-build', 'space-match', 'space-memory', 'space-guess', 'space-order', 'space-run', 'space-fly'],
  science: ['science-sort', 'science-explore', 'science-run', 'science-body'],
  bahasa: ['bahasa-write', 'bahasa-run', 'bahasa-build', 'bahasa-join', 'bahasa-explore'],
  english: ['english-write', 'english-run', 'english-build', 'english-join', 'english-explore'],
  logic: ['logic-maze', 'logic-square', 'logic-fit', 'logic-sort', 'logic-next', 'logic-odd', 'logic-balance', 'logic-mirror', 'logic-line'],
};

/** Every address apart from the front page, without the leading slash. */
export const routes = (): string[] => [
  'passport',
  ...Object.entries(WORLD_GAMES).flatMap(([world, games]) => [
    `world/${world}`,
    `adventure/${world}`,
    ...games.flatMap((game) => [
      `game/${game}`,
      ...Array.from({ length: LEVEL_COUNT }, (_, i) => `play/${game}/${i + 1}`),
    ]),
  ]),
];
