import type { Block } from "../templates/blocks";

/**
 * Splits a column of measured blocks into pages. A block marked `keep` moves
 * to the next page together with the block after it, so a heading or an entry
 * head is never left alone at the bottom of a page.
 */
export function paginate(blocks: Block[], heights: number[], pageH: number): string[][] {
  const pages: string[][] = [[]];
  let y = 0;
  for (let i = 0; i < blocks.length; i++) {
    let need = heights[i];
    // Chain of keep-with-next blocks plus the first block after the chain.
    for (let j = i; j < blocks.length - 1 && blocks[j].keep; j++) need += heights[j + 1];
    if (y > 0 && y + need > pageH + 0.5) {
      pages.push([]);
      y = 0;
    }
    pages[pages.length - 1].push(blocks[i].id);
    y += heights[i];
  }
  return pages;
}
