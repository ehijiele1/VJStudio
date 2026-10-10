export interface WrapResult {
  lines: string[];
  lineHeight: number;
}

/** Word-wrap text to fit a max width, respecting max lines. */
export function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3,
): WrapResult {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth || !current) {
      current = test;
    } else {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return { lines, lineHeight: Math.round(ctx.measureText("M").width * 1.2) };
}

export function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  maxLines = 3,
  align: CanvasTextAlign = "left",
): number {
  const { lines, lineHeight } = wrapText(ctx, text, maxWidth, maxLines);
  ctx.textAlign = align;
  ctx.textBaseline = "top";
  lines.forEach((line, i) => {
    ctx.fillText(line, x, y + i * lineHeight);
  });
  return lines.length * lineHeight;
}
