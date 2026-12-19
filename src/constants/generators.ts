export const TARGET_GENERATORS = [
  'Gemini',
  'Flux.1 Schnell',
  'Flux.1 Dev',
  'Midjourney v6.1',
  'Stable Diffusion XL',
  'DALL-E 3',
  'Claude / GPT-4',
] as const;

export type TargetGenerator = (typeof TARGET_GENERATORS)[number];
