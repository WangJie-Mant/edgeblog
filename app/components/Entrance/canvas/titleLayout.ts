export const TITLE =
  "何物徒留名字？何物遍开幽谷？何物映自身于镜水？何物象征拯救世界的孤独牺牲？";
export const TITLE_FONT = "900 29px system-ui, sans-serif";
export const FONT_SIZE = 29;
const LINE_HEIGHT = 39;

export type PlacedChar = {
  char: string;
  x: number;
  y: number;
  index: number;
};

export function placeTitle(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const chars = Array.from(TITLE);
  const widths = chars.map((char) => ctx.measureText(char).width);
  const maxWidth = Math.max(FONT_SIZE, width - 48);
  const rows: { indices: number[]; width: number }[] = [{ indices: [], width: 0 }];
  let phraseStart = 0;
  for (let end = 0; end < chars.length; end++) {
    if (chars[end] !== "？" && end !== chars.length - 1) continue;
    const phraseIndices = Array.from(
      { length: end - phraseStart + 1 },
      (_, offset) => phraseStart + offset,
    );
    const phraseWidth = phraseIndices.reduce((sum, index) => sum + widths[index], 0);
    let row = rows[rows.length - 1];
    if (row.indices.length > 0 && row.width + phraseWidth > maxWidth) {
      row = { indices: [], width: 0 };
      rows.push(row);
    }
    for (const index of phraseIndices) {
      if (row.indices.length > 0 && row.width + widths[index] > maxWidth) {
        row = { indices: [], width: 0 };
        rows.push(row);
      }
      row.indices.push(index);
      row.width += widths[index];
    }
    phraseStart = end + 1;
  }

  const firstY = height / 2 - ((rows.length - 1) * LINE_HEIGHT) / 2;
  const placed: PlacedChar[] = [];
  rows.forEach((row, rowIndex) => {
    let x = (width - row.width) / 2;
    const y = firstY + rowIndex * LINE_HEIGHT;
    row.indices.forEach((index) => {
      placed.push({ char: chars[index], x, y, index });
      x += widths[index];
    });
  });
  return placed;
}
