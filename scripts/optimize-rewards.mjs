/**
 * Converts reward PNG assets to optimized WebP files and reports size savings.
 * Run with `npm run assets:rewards`; generated files are written to public/rewards.
 */
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const rewardNames = [
  'xinjiang-flight',
  'wild-camping',
  'soft-companion',
  'botanical-tree',
  'luxury-spa',
];

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rewardsDir = path.resolve(scriptDir, '../public/rewards');

for (const name of rewardNames) {
  const input = path.join(rewardsDir, `${name}.png`);
  const output = path.join(rewardsDir, `${name}.webp`);

  await sharp(input).webp({ quality: 84, effort: 5 }).toFile(output);

  const [sourceStats, outputStats] = await Promise.all([
    stat(input),
    stat(output),
  ]);
  const reduction = Math.round(
    (1 - outputStats.size / sourceStats.size) * 100,
  );

  console.log(`${name}: ${outputStats.size} bytes (${reduction}% smaller)`);
}
