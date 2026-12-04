import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const assets = join(root, 'assets');

async function render(input, output, size) {
  const svg = await readFile(join(assets, input), 'utf8');
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
  await writeFile(join(assets, output), png);
}

await Promise.all([
  render('daylight-icon.svg', 'icon.png', 1024),
  render('daylight-foreground.svg', 'android-icon-foreground.png', 1024),
  render('daylight-monochrome.svg', 'android-icon-monochrome.png', 1024),
  render('daylight-splash.svg', 'splash-icon.png', 512),
  render('daylight-icon.svg', 'favicon.png', 96),
]);

console.log('Generated Daylight launcher, adaptive, splash, and favicon assets.');
