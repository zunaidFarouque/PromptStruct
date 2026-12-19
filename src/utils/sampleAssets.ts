import type { Asset, RunRecord } from '@/types';

export function createSvgBlob(svgContent: string): Blob {
  return new Blob([svgContent], { type: 'image/svg+xml' });
}

export function generateSampleGalleryData(
  promptId = 'prompt_cyberpunk_agent',
  projectId = 'proj_cinematic_portraits',
  projectName = 'Cinematic Character Portraits'
): { assets: Asset[]; runs: RunRecord[] } {
  const baseTime = Date.now() - 3600000; // 1 hour ago

  // 1. Neon Cyan Operative (Flux.1 Dev)
  const svgCyan = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
    <defs>
      <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#09090b"/>
        <stop offset="60%" stop-color="#111827"/>
        <stop offset="100%" stop-color="#042f2e"/>
      </linearGradient>
      <radialGradient id="glowCyan" cx="0.5" cy="0.4" r="0.4">
        <stop offset="0%" stop-color="#06b6d4" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#06b6d4" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="implantGlow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0%" stop-color="#38bdf8"/>
        <stop offset="60%" stop-color="#0284c7"/>
        <stop offset="100%" stop-color="#0369a1" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="800" height="800" fill="url(#bgGrad)"/>
    <circle cx="400" cy="350" r="320" fill="url(#glowCyan)"/>
    <!-- Cybernetic silhouette -->
    <path d="M 260 760 C 270 540 310 440 370 340 C 375 250 425 250 430 340 C 490 440 530 540 540 760 Z" fill="#18181b" stroke="#27272a" stroke-width="2"/>
    <!-- Head silhouette -->
    <ellipse cx="400" cy="300" rx="90" ry="120" fill="#27272a"/>
    <!-- High-collar Techwear -->
    <path d="M 310 450 L 400 520 L 490 450 L 460 620 L 340 620 Z" fill="#09090b" stroke="#06b6d4" stroke-width="2" stroke-opacity="0.6"/>
    <!-- Glowing ocular optic right eye -->
    <circle cx="430" cy="285" r="28" fill="url(#implantGlow)"/>
    <circle cx="430" cy="285" r="10" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2"/>
    <!-- HUD reticle circles & crosshairs -->
    <circle cx="430" cy="285" r="44" stroke="#06b6d4" stroke-width="1.5" stroke-dasharray="6,4" fill="none" opacity="0.8"/>
    <line x1="375" y1="285" x2="485" y2="285" stroke="#06b6d4" stroke-width="0.8" opacity="0.5"/>
    <line x1="430" y1="230" x2="430" y2="340" stroke="#06b6d4" stroke-width="0.8" opacity="0.5"/>
    <!-- Micro-circuitry traces -->
    <path d="M 430 285 L 490 285 L 515 320 L 515 390" stroke="#38bdf8" stroke-width="2" fill="none" opacity="0.8"/>
    <path d="M 430 285 L 430 350 L 450 380" stroke="#06b6d4" stroke-width="1.5" fill="none" opacity="0.8"/>
    <!-- HUD text overlay -->
    <rect x="40" y="40" width="180" height="32" rx="6" fill="#000000" fill-opacity="0.7" stroke="#06b6d4" stroke-width="1"/>
    <text x="50" y="61" fill="#38bdf8" font-family="monospace" font-size="13" font-weight="bold">FLUX.1 DEV #8492041</text>
    <rect x="40" y="720" width="310" height="40" rx="6" fill="#000000" fill-opacity="0.8" stroke="#27272a" stroke-width="1"/>
    <text x="55" y="745" fill="#f4f4f5" font-family="sans-serif" font-size="14" font-weight="600">Cyberpunk Operative: Neon Cyan</text>
  </svg>`;

  // 2. Amber Gold Neo-Noir (Midjourney v6.1)
  const svgAmber = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
    <defs>
      <linearGradient id="bgAmber" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#09090b"/>
        <stop offset="50%" stop-color="#18181b"/>
        <stop offset="100%" stop-color="#291e0a"/>
      </linearGradient>
      <radialGradient id="glowAmber" cx="0.6" cy="0.35" r="0.45">
        <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.4"/>
        <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="800" height="800" fill="url(#bgAmber)"/>
    <circle cx="480" cy="320" r="300" fill="url(#glowAmber)"/>
    <!-- Profile silhouette -->
    <path d="M 240 760 C 270 580 320 480 380 400 C 440 370 480 320 490 240 C 470 200 420 190 380 230 C 330 290 310 390 280 480 Z" fill="#18181b" stroke="#f59e0b" stroke-width="1.5" stroke-opacity="0.7"/>
    <!-- Golden rim lighting arc -->
    <path d="M 490 220 Q 520 280 480 360 Q 440 430 400 480 L 410 520 L 460 760" fill="none" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>
    <circle cx="460" cy="260" r="14" fill="#fbbf24" opacity="0.9"/>
    <!-- Weathered carbon armor lines -->
    <line x1="320" y1="520" x2="420" y2="520" stroke="#71717a" stroke-width="2"/>
    <line x1="300" y1="560" x2="440" y2="560" stroke="#71717a" stroke-width="2"/>
    <line x1="280" y1="600" x2="450" y2="600" stroke="#f59e0b" stroke-width="1.5" opacity="0.6"/>
    <!-- HUD text overlay -->
    <rect x="40" y="40" width="195" height="32" rx="6" fill="#000000" fill-opacity="0.7" stroke="#f59e0b" stroke-width="1"/>
    <text x="50" y="61" fill="#fbbf24" font-family="monospace" font-size="13" font-weight="bold">MIDJOURNEY V6.1 #291048</text>
    <rect x="40" y="720" width="310" height="40" rx="6" fill="#000000" fill-opacity="0.8" stroke="#27272a" stroke-width="1"/>
    <text x="55" y="745" fill="#f4f4f5" font-family="sans-serif" font-size="14" font-weight="600">Neo-Tokyo Infiltrator: Amber Rim</text>
  </svg>`;

  // 3. Emerald Green Server Vault (SDXL Turbo)
  const svgEmerald = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
    <defs>
      <linearGradient id="bgEmerald" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#022c22"/>
        <stop offset="40%" stop-color="#09090b"/>
        <stop offset="100%" stop-color="#064e3b"/>
      </linearGradient>
      <radialGradient id="glowGreen" cx="0.4" cy="0.45" r="0.45">
        <stop offset="0%" stop-color="#10b981" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#10b981" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="800" height="800" fill="url(#bgEmerald)"/>
    <circle cx="360" cy="380" r="320" fill="url(#glowGreen)"/>
    <!-- Server racks silhouette in mist -->
    <rect x="80" y="140" width="100" height="520" fill="#09090b" stroke="#059669" stroke-width="1" opacity="0.6"/>
    <rect x="620" y="140" width="100" height="520" fill="#09090b" stroke="#059669" stroke-width="1" opacity="0.6"/>
    <!-- Server LED dots -->
    <circle cx="100" cy="180" r="4" fill="#34d399"/>
    <circle cx="115" cy="180" r="4" fill="#34d399"/>
    <circle cx="100" cy="220" r="4" fill="#34d399"/>
    <circle cx="640" cy="180" r="4" fill="#34d399"/>
    <circle cx="655" cy="180" r="4" fill="#34d399"/>
    <!-- Central figure with glowing visor -->
    <ellipse cx="400" cy="360" rx="100" ry="130" fill="#18181b"/>
    <rect x="330" y="330" width="140" height="30" rx="8" fill="#10b981" stroke="#6ee7b7" stroke-width="2"/>
    <line x1="330" y1="345" x2="470" y2="345" stroke="#ffffff" stroke-width="1" opacity="0.8"/>
    <!-- HUD text overlay -->
    <rect x="40" y="40" width="180" height="32" rx="6" fill="#000000" fill-opacity="0.7" stroke="#10b981" stroke-width="1"/>
    <text x="50" y="61" fill="#34d399" font-family="monospace" font-size="13" font-weight="bold">SDXL TURBO #750192</text>
    <rect x="40" y="720" width="310" height="40" rx="6" fill="#000000" fill-opacity="0.8" stroke="#27272a" stroke-width="1"/>
    <text x="55" y="745" fill="#f4f4f5" font-family="sans-serif" font-size="14" font-weight="600">Quantum Vault: Emerald Visor</text>
  </svg>`;

  // 4. Infrared Crimson Orbital (Flux.1 Schnell)
  const svgCrimson = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
    <defs>
      <linearGradient id="bgCrimson" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#4c0519"/>
        <stop offset="50%" stop-color="#09090b"/>
        <stop offset="100%" stop-color="#2e1065"/>
      </linearGradient>
      <radialGradient id="glowRed" cx="0.5" cy="0.4" r="0.45">
        <stop offset="0%" stop-color="#f43f5e" stop-opacity="0.4"/>
        <stop offset="100%" stop-color="#a855f7" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="800" height="800" fill="url(#bgCrimson)"/>
    <circle cx="400" cy="320" r="300" fill="url(#glowRed)"/>
    <!-- Orbital curve -->
    <path d="M 0 550 Q 400 450 800 550" stroke="#f43f5e" stroke-width="2" fill="none" opacity="0.6"/>
    <!-- Figure with holographic nanoweave coat -->
    <ellipse cx="400" cy="290" rx="85" ry="115" fill="#18181b"/>
    <path d="M 280 420 L 400 500 L 520 420 L 580 760 L 220 760 Z" fill="#09090b" stroke="#f43f5e" stroke-width="1.5"/>
    <polygon points="400,380 430,420 370,420" fill="#a855f7" opacity="0.8"/>
    <!-- Crimson cybernetic ocular line -->
    <circle cx="375" cy="275" r="8" fill="#f43f5e"/>
    <circle cx="425" cy="275" r="8" fill="#f43f5e"/>
    <line x1="360" y1="275" x2="440" y2="275" stroke="#fda4af" stroke-width="1.5"/>
    <!-- HUD text overlay -->
    <rect x="40" y="40" width="190" height="32" rx="6" fill="#000000" fill-opacity="0.7" stroke="#f43f5e" stroke-width="1"/>
    <text x="50" y="61" fill="#fb7185" font-family="monospace" font-size="13" font-weight="bold">FLUX SCHNELL #401827</text>
    <rect x="40" y="720" width="320" height="40" rx="6" fill="#000000" fill-opacity="0.8" stroke="#27272a" stroke-width="1"/>
    <text x="55" y="745" fill="#f4f4f5" font-family="sans-serif" font-size="14" font-weight="600">Orbital Balcony: Crimson Nanoweave</text>
  </svg>`;

  const blobCyan = createSvgBlob(svgCyan);
  const blobAmber = createSvgBlob(svgAmber);
  const blobEmerald = createSvgBlob(svgEmerald);
  const blobCrimson = createSvgBlob(svgCrimson);

  const runs: RunRecord[] = [
    {
      id: 'run_showcase_1',
      promptId,
      promptName: 'Cyberpunk Operative: Master Multi-Field Studio',
      projectId,
      projectName,
      versionId: 'ver_showcase_1',
      renderedPrompt:
        'A masterwork cinematic portrait of an enigmatic cyber-archaeologist wearing neural augments, striking three-quarter portrait staring directly into lens, glowing ocular optics with neon cyan & amber gold circuitry, wearing tactical carbon fiber techwear jacket, shot on Hasselblad H6D-100c, 100mm f/2.2, cinematic chiaroscuro rim lighting, 65% volumetric fog, ray-traced caustics, 8k resolution, IMAX composition --no cartoon, 3D render, low quality, blurry',
      controlValues: {
        'Subject': 'an enigmatic cyber-archaeologist wearing neural augments',
        'Pose & Angle': 'striking three-quarter portrait staring directly into lens',
        'Accent Luminescence': 'neon cyan & amber gold',
        'Atmospheric Haze': '65',
        'Lighting Scheme': 'dramatic chiaroscuro with sharp rim light',
        'Volumetric Atmosphere': true,
        'Artistic Post-Processing': true,
      },
      structureSnapshot: [],
      modelProfile: 'Flux.1 Dev',
      seed: '8492041',
      aspectRatio: '1:1',
      createdAt: baseTime,
    },
    {
      id: 'run_showcase_2',
      promptId,
      promptName: 'Cyberpunk Operative: Master Multi-Field Studio',
      projectId,
      projectName,
      versionId: 'ver_showcase_2',
      renderedPrompt:
        'A masterwork cinematic portrait of an enigmatic cyber-archaeologist wearing neural augments, dynamic profile action stance looking off-camera, glowing ocular optics with amber gold circuitry, rain-slicked Neo-Tokyo alleyway at midnight, volumetric neon noir with hazy god rays, natural fabric tension creasing, shot on Hasselblad H6D-100c, 100mm f/2.2',
      controlValues: {
        'Subject': 'an enigmatic cyber-archaeologist wearing neural augments',
        'Pose & Angle': 'dynamic profile action stance looking off-camera',
        'Accent Luminescence': 'amber gold',
        'Atmospheric Haze': '80',
        'Lighting Scheme': 'volumetric neon noir with hazy god rays',
        'Volumetric Atmosphere': true,
        'Artistic Post-Processing': true,
      },
      structureSnapshot: [],
      modelProfile: 'Midjourney v6.1',
      seed: '291048',
      aspectRatio: '1:1',
      createdAt: baseTime + 600000,
    },
    {
      id: 'run_showcase_3',
      promptId,
      promptName: 'Cyberpunk Operative: Master Multi-Field Studio',
      projectId,
      projectName,
      versionId: 'ver_showcase_3',
      renderedPrompt:
        'A masterwork cinematic portrait of an enigmatic cyber-archaeologist, intimate low-angle close-up looking upward, glowing ocular optics with emerald green & bismuth bronze circuitry, subterranean obsidian quantum server vault, 65% volumetric fog, pristine studio optics, award-winning cinematography',
      controlValues: {
        'Subject': 'an enigmatic cyber-archaeologist',
        'Pose & Angle': 'intimate low-angle close-up looking upward',
        'Accent Luminescence': 'emerald green & bismuth bronze',
        'Atmospheric Haze': '65',
        'Environment': 'subterranean obsidian quantum server vault',
        'Volumetric Atmosphere': true,
        'Artistic Post-Processing': true,
      },
      structureSnapshot: [],
      modelProfile: 'SDXL Turbo',
      seed: '750192',
      aspectRatio: '1:1',
      createdAt: baseTime + 1200000,
    },
    {
      id: 'run_showcase_4',
      promptId,
      promptName: 'Cyberpunk Operative: Master Multi-Field Studio',
      projectId,
      projectName,
      versionId: 'ver_showcase_4',
      renderedPrompt:
        'A masterwork cinematic portrait of an enigmatic cyber-archaeologist, wearing ornate high-collar holographic nanoweave formal coat, glowing ocular optics with infrared crimson & violet circuitry, brutalist floating aerostat balcony overlooking orbital sunrise, 8k resolution, IMAX composition',
      controlValues: {
        'Subject': 'an enigmatic cyber-archaeologist',
        'Attire Style': 'ornate high-collar holographic nanoweave formal coat',
        'Accent Luminescence': 'infrared crimson & violet',
        'Environment': 'brutalist floating aerostat balcony overlooking orbital sunrise',
        'Volumetric Atmosphere': false,
        'Artistic Post-Processing': true,
      },
      structureSnapshot: [],
      modelProfile: 'Flux.1 Schnell',
      seed: '401827',
      aspectRatio: '1:1',
      createdAt: baseTime + 1800000,
    },
  ];

  const assets: Asset[] = [
    {
      id: 'asset_showcase_1',
      runId: 'run_showcase_1',
      promptId,
      projectId,
      originalBlob: blobCyan,
      thumbnailBlob: blobCyan,
      mimeType: 'image/svg+xml',
      width: 800,
      height: 800,
      sizeBytes: svgCyan.length,
      isFavorite: true,
      createdAt: baseTime,
    },
    {
      id: 'asset_showcase_2',
      runId: 'run_showcase_2',
      promptId,
      projectId,
      originalBlob: blobAmber,
      thumbnailBlob: blobAmber,
      mimeType: 'image/svg+xml',
      width: 800,
      height: 800,
      sizeBytes: svgAmber.length,
      isFavorite: true,
      createdAt: baseTime + 600000,
    },
    {
      id: 'asset_showcase_3',
      runId: 'run_showcase_3',
      promptId,
      projectId,
      originalBlob: blobEmerald,
      thumbnailBlob: blobEmerald,
      mimeType: 'image/svg+xml',
      width: 800,
      height: 800,
      sizeBytes: svgEmerald.length,
      isFavorite: false,
      createdAt: baseTime + 1200000,
    },
    {
      id: 'asset_showcase_4',
      runId: 'run_showcase_4',
      promptId,
      projectId,
      originalBlob: blobCrimson,
      thumbnailBlob: blobCrimson,
      mimeType: 'image/svg+xml',
      width: 800,
      height: 800,
      sizeBytes: svgCrimson.length,
      isFavorite: false,
      createdAt: baseTime + 1800000,
    },
  ];

  return { assets, runs };
}
