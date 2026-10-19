export type WeaveTextConfig = {
  items: string[];
  separator: "•" | "/";
};

export function parseWeaveText(markdown: string): WeaveTextConfig {
  const items: string[] = [];
  let separator: WeaveTextConfig["separator"] = "•";

  for (const line of markdown.split(/\r?\n/)) {
    const trimmed = line.trim();
    const setting = trimmed.match(/^separator:\s*([•/])\s*$/i);
    if (setting) {
      separator = setting[1] as WeaveTextConfig["separator"];
      continue;
    }
    const item = trimmed.match(/^[-*]\s+(.+)$/);
    if (item) items.push(item[1].trim());
  }

  return { items, separator };
}

export function composeTrackText(config: WeaveTextConfig, startIndex: number) {
  const { items, separator } = config;
  if (items.length === 0) return "";
  const count = Math.min(3, items.length);
  return Array.from(
    { length: count },
    (_, offset) => items[(startIndex + offset) % items.length],
  ).join(` ${separator} `);
}
