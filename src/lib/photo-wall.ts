/** Decides which photos the gallery wall shows, and in which order. */

/** Photos in one block of the wall. The first and last are large; see gallery.astro. */
export const BLOCK_SIZE = 10;
const LARGE_POSITIONS = [0, BLOCK_SIZE - 1];
/** Smaller photos would look soft in a large tile. */
const LARGE_MIN_WIDTH = 1200;

export interface WallPhoto {
  width: number;
  building: string;
  category: string;
}

/** Repeatable random numbers, so Back can show the same photos again. */
function randomFrom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
  };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

/** Takes one item from each list in turn until all are used. */
function takeTurns<T>(lists: T[][]): T[] {
  const longest = Math.max(0, ...lists.map((list) => list.length));
  return Array.from({ length: longest }, (_, turn) =>
    lists.flatMap((list) => list.slice(turn, turn + 1)),
  ).flat();
}

/**
 * A random order that stays varied. Buildings within a category take turns, and categories are
 * mixed by the square root of their size: otherwise most walls would show only medical offices,
 * or, with equal shares, the same three shop photos every time.
 */
export function arrangeWall<T extends WallPhoto>(photos: T[], seed: number): T[] {
  const random = randomFrom(seed);
  const groups = (items: T[], key: 'category' | 'building') => {
    const names = [...new Set(items.map((item) => item[key]))];
    return shuffle(names, random).map((name) => items.filter((item) => item[key] === name));
  };

  const order = groups(shuffle(photos, random), 'category')
    .flatMap((category) =>
      takeTurns(groups(category, 'building')).map((photo, index) => ({
        photo,
        rank: (index + random()) / Math.sqrt(category.length),
      })),
    )
    .sort((a, b) => a.rank - b.rank)
    .map(({ photo }) => photo);

  for (let start = 0; start + BLOCK_SIZE <= order.length; start += BLOCK_SIZE) {
    for (const position of LARGE_POSITIONS) {
      if (order[start + position].width >= LARGE_MIN_WIDTH) continue;
      const sharp = order.findIndex(
        ({ width }, index) =>
          index > start && index < start + BLOCK_SIZE - 1 && width >= LARGE_MIN_WIDTH,
      );
      if (sharp < 0) continue;
      [order[start + position], order[sharp]] = [order[sharp], order[start + position]];
    }
  }
  return order;
}
