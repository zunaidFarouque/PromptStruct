import Dexie, { type EntityTable } from 'dexie';
import type {
  Workspace,
  Folder,
  Project,
  Prompt,
  Version,
  RunRecord,
  Asset,
  Variable,
  PromptUIState,
} from '@/types';
import { generateId } from './utils';
import { generateSampleGalleryData } from '@/utils/sampleAssets';

export class PromptStructDB extends Dexie {
  workspaces!: EntityTable<Workspace, 'id'>;
  folders!: EntityTable<Folder, 'id'>;
  projects!: EntityTable<Project, 'id'>;
  prompts!: EntityTable<Prompt, 'id'>;
  versions!: EntityTable<Version, 'id'>;
  runs!: EntityTable<RunRecord, 'id'>;
  assets!: EntityTable<Asset, 'id'>;
  variables!: EntityTable<Variable, 'name'>;
  promptUIStates!: EntityTable<PromptUIState & { promptId: string }, 'promptId'>;

  constructor() {
    super('PromptStructV2DB');
    this.version(1).stores({
      workspaces: 'id, name, createdAt',
      folders: 'id, workspaceId, parentId, name',
      projects: 'id, folderId, name, *tags, createdAt, updatedAt',
      prompts: 'id, projectId, name, *tags, createdAt, updatedAt',
      versions: 'id, promptId, isAutoSave, createdAt',
      runs: 'id, promptId, projectId, createdAt',
      assets: 'id, runId, promptId, projectId, isFavorite, rating, createdAt',
      variables: 'name, updatedAt',
      promptUIStates: 'promptId',
    });
  }
}

export const db = new PromptStructDB();

// Initialize default workspace and sample project if empty
export async function initializeDatabase() {
  const workspaceCount = await db.workspaces.count();
  if (workspaceCount === 0) {
    const defaultWorkspaceId = 'ws_default';
    await db.workspaces.add({
      id: defaultWorkspaceId,
      name: 'Personal Workspace',
      createdAt: Date.now(),
    });

    const defaultFolderId = 'folder_creative';
    await db.folders.add({
      id: defaultFolderId,
      workspaceId: defaultWorkspaceId,
      name: 'Creative Explorations',
      color: '#3b82f6',
      createdAt: Date.now(),
    });

    const sampleProjectId = 'proj_cinematic_portraits';
    await db.projects.add({
      id: sampleProjectId,
      folderId: defaultFolderId,
      name: 'Cinematic Character Portraits',
      description: 'Modular high-fidelity character studio for Flux.1, Midjourney v6, and SDXL',
      tags: ['Character', 'Portraits', 'Photorealistic', 'Flux.1'],
      settings: {
        autoSaveEnabled: true,
        autoSaveInterval: 30000,
        defaultModelProfile: 'Flux.1 Schnell',
      },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    const samplePromptId = 'prompt_cyberpunk_agent';
    const sampleVersionId = generateId('ver');

    const sampleStructure = [
      {
        id: 'elem_subject_identity',
        name: '1. Subject & Character Core',
        enabled: true,
        content: 'A masterwork cinematic portrait of {{text:Subject:an enigmatic cyber-archaeologist wearing neural augments}}, {{select:Pose & Angle:striking three-quarter portrait staring directly into lens|dynamic profile action stance looking off-camera|intimate low-angle close-up looking upward}}, glowing ocular optics with {{random:Accent Luminescence:neon cyan & amber gold|infrared crimson & violet|emerald green & bismuth bronze|electric cobalt & molten copper}} circuitry',
        autoRemoveEmptyLines: true,
      },
      {
        id: 'elem_wardrobe_materials',
        name: '2. Wardrobe & Tactile Materials',
        enabled: true,
        content: 'wearing {{select:Attire Style:weathered ballistic techwear with matte carbon plates|high-collar holographic nanoweave formal coat|heavy reinforced cybernetic exo-rig with exposed hydraulics}}, detailed with {{multiselect:Material Details:carbon fiber weave|tactical nylon straps|weathered brass filigree|micro-circuit inlays|scratched titanium plating}} and natural fabric tension creasing',
        autoRemoveEmptyLines: true,
      },
      {
        id: 'elem_environment_atmosphere',
        name: '3. Environment & Atmosphere',
        enabled: true,
        content: 'set against {{select:Environment:rain-slicked Neo-Tokyo alleyway at midnight|subterranean obsidian quantum server vault|brutalist floating aerostat balcony overlooking orbital sunrise}}, {{toggle:Volumetric Atmosphere}}shrouded in {{slider:Atmospheric Haze:65:0:100:5}}% volumetric fog and {{slider:Rain & Particle Density:40:0:100:10}}% suspended airborne moisture droplets{{/toggle:Volumetric Atmosphere}}',
        autoRemoveEmptyLines: true,
      },
      {
        id: 'elem_camera_cinematography',
        name: '4. Camera & Cinematic Optics',
        enabled: true,
        content: '#photorealistic_camera_preset, illuminated by {{select:Lighting Scheme:dramatic chiaroscuro with sharp rim light|volumetric neon noir with hazy god rays|diffused golden hour studio softbox}}, shallow depth of field, creamy circular bokeh, award-winning cinematography',
        autoRemoveEmptyLines: true,
      },
      {
        id: 'elem_post_processing_fx',
        name: '5. Post-Processing & Rendering Enhancers',
        enabled: true,
        content: '{{toggle:Artistic Post-Processing}}mastered with {{multiselect:Render Enhancers:Unreal Engine 5.4 render|OctaneRender photorealism|Ray-traced caustics|Color graded 35mm film|Subsurface skin scattering}}, subtle {{slider:Vignette Intensity:30:0:100:5}}% peripheral lens vignette, 8k resolution, IMAX aspect ratio, masterpiece composition{{/toggle:Artistic Post-Processing}}',
        autoRemoveEmptyLines: true,
      },
      {
        id: 'elem_negative_restrictions',
        name: '6. Negative Restrictions',
        enabled: true,
        content: '{{toggle:Enable Negative Restrictions}}--no cartoon, 3D render, low quality, blurry, distorted anatomy, extra limbs, plastic skin, oversaturated, deformed hands, watermark, signature{{/toggle:Enable Negative Restrictions}}',
        autoRemoveEmptyLines: true,
      },
    ];

    await db.prompts.add({
      id: samplePromptId,
      projectId: sampleProjectId,
      name: 'Cyberpunk Operative: Master Multi-Field Studio',
      tags: ['Cyberpunk', 'Hasselblad', 'Photorealistic', 'Flux.1'],
      currentVersionId: sampleVersionId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    await db.versions.add({
      id: sampleVersionId,
      promptId: samplePromptId,
      structure: sampleStructure,
      isAutoSave: false,
      createdAt: Date.now(),
    });

    // Preset starred controls covering all control types for the quick-use demo
    await db.promptUIStates.add({
      promptId: samplePromptId,
      starredControls: {
        'elem_subject_identity': ['Subject', 'Pose & Angle', 'Accent Luminescence'],
        'elem_wardrobe_materials': ['Material Details'],
        'elem_environment_atmosphere': ['Volumetric Atmosphere', 'Atmospheric Haze'],
        'elem_post_processing_fx': ['Artistic Post-Processing'],
      },
      starredTextBoxes: [],
      uiGlobalControlValues: {
        'Subject': 'an enigmatic cyber-archaeologist wearing neural augments',
        'Pose & Angle': 'striking three-quarter portrait staring directly into lens',
        'Accent Luminescence': 'neon cyan & amber gold',
        'Attire Style': 'weathered ballistic techwear with matte carbon plates',
        'Material Details': ['carbon fiber weave', 'tactical nylon straps'],
        'Environment': 'rain-slicked Neo-Tokyo alleyway at midnight',
        'Volumetric Atmosphere': true,
        'Atmospheric Haze': '65',
        'Rain & Particle Density': '40',
        'Lighting Scheme': 'dramatic chiaroscuro with sharp rim light',
        'Artistic Post-Processing': true,
        'Render Enhancers': ['Unreal Engine 5.4 render', 'OctaneRender photorealism'],
        'Vignette Intensity': '30',
        'Enable Negative Restrictions': true,
      },
      uiCollapsedByElementId: {},
    });

    // Sample variable
    await db.variables.add({
      name: '#photorealistic_camera_preset',
      value: 'shot on Hasselblad H6D-100c, 100mm f/2.2, pristine studio optics, hyper-realistic sub-surface skin scattering',
      updatedAt: Date.now(),
    });
  } else {
    // If DB already exists, ensure the showcase prompt has the comprehensive multi-field template
    const samplePromptId = 'prompt_cyberpunk_agent';
    const existingPrompt = await db.prompts.get(samplePromptId);
    if (existingPrompt) {
      const version = await db.versions.get(existingPrompt.currentVersionId);
      const hasAllTypes = version?.structure?.some(s => s.content.includes('multiselect') && s.content.includes('random'));
      if (!hasAllTypes) {
        const updatedStructure = [
          {
            id: 'elem_subject_identity',
            name: '1. Subject & Character Core',
            enabled: true,
            content: 'A masterwork cinematic portrait of {{text:Subject:an enigmatic cyber-archaeologist wearing neural augments}}, {{select:Pose & Angle:striking three-quarter portrait staring directly into lens|dynamic profile action stance looking off-camera|intimate low-angle close-up looking upward}}, glowing ocular optics with {{random:Accent Luminescence:neon cyan & amber gold|infrared crimson & violet|emerald green & bismuth bronze|electric cobalt & molten copper}} circuitry',
            autoRemoveEmptyLines: true,
          },
          {
            id: 'elem_wardrobe_materials',
            name: '2. Wardrobe & Tactile Materials',
            enabled: true,
            content: 'wearing {{select:Attire Style:weathered ballistic techwear with matte carbon plates|high-collar holographic nanoweave formal coat|heavy reinforced cybernetic exo-rig with exposed hydraulics}}, detailed with {{multiselect:Material Details:carbon fiber weave|tactical nylon straps|weathered brass filigree|micro-circuit inlays|scratched titanium plating}} and natural fabric tension creasing',
            autoRemoveEmptyLines: true,
          },
          {
            id: 'elem_environment_atmosphere',
            name: '3. Environment & Atmosphere',
            enabled: true,
            content: 'set against {{select:Environment:rain-slicked Neo-Tokyo alleyway at midnight|subterranean obsidian quantum server vault|brutalist floating aerostat balcony overlooking orbital sunrise}}, {{toggle:Volumetric Atmosphere}}shrouded in {{slider:Atmospheric Haze:65:0:100:5}}% volumetric fog and {{slider:Rain & Particle Density:40:0:100:10}}% suspended airborne moisture droplets{{/toggle:Volumetric Atmosphere}}',
            autoRemoveEmptyLines: true,
          },
          {
            id: 'elem_camera_cinematography',
            name: '4. Camera & Cinematic Optics',
            enabled: true,
            content: '#photorealistic_camera_preset, illuminated by {{select:Lighting Scheme:dramatic chiaroscuro with sharp rim light|volumetric neon noir with hazy god rays|diffused golden hour studio softbox}}, shallow depth of field, creamy circular bokeh, award-winning cinematography',
            autoRemoveEmptyLines: true,
          },
          {
            id: 'elem_post_processing_fx',
            name: '5. Post-Processing & Rendering Enhancers',
            enabled: true,
            content: '{{toggle:Artistic Post-Processing}}mastered with {{multiselect:Render Enhancers:Unreal Engine 5.4 render|OctaneRender photorealism|Ray-traced caustics|Color graded 35mm film|Subsurface skin scattering}}, subtle {{slider:Vignette Intensity:30:0:100:5}}% peripheral lens vignette, 8k resolution, IMAX aspect ratio, masterpiece composition{{/toggle:Artistic Post-Processing}}',
            autoRemoveEmptyLines: true,
          },
          {
            id: 'elem_negative_restrictions',
            name: '6. Negative Restrictions',
            enabled: true,
            content: '{{toggle:Enable Negative Restrictions}}--no cartoon, 3D render, low quality, blurry, distorted anatomy, extra limbs, plastic skin, oversaturated, deformed hands, watermark, signature{{/toggle:Enable Negative Restrictions}}',
            autoRemoveEmptyLines: true,
          },
        ];

        await db.prompts.update(samplePromptId, {
          name: 'Cyberpunk Operative: Master Multi-Field Studio',
          tags: ['Cyberpunk', 'Hasselblad', 'Photorealistic', 'Flux.1'],
          updatedAt: Date.now(),
        });

        await db.versions.update(existingPrompt.currentVersionId, {
          structure: updatedStructure,
        });

        await db.promptUIStates.put({
          promptId: samplePromptId,
          starredControls: {
            'elem_subject_identity': ['Subject', 'Pose & Angle', 'Accent Luminescence'],
            'elem_wardrobe_materials': ['Material Details'],
            'elem_environment_atmosphere': ['Volumetric Atmosphere', 'Atmospheric Haze'],
            'elem_post_processing_fx': ['Artistic Post-Processing'],
          },
          starredTextBoxes: [],
          uiGlobalControlValues: {
            'Subject': 'an enigmatic cyber-archaeologist wearing neural augments',
            'Pose & Angle': 'striking three-quarter portrait staring directly into lens',
            'Accent Luminescence': 'neon cyan & amber gold',
            'Attire Style': 'weathered ballistic techwear with matte carbon plates',
            'Material Details': ['carbon fiber weave', 'tactical nylon straps'],
            'Environment': 'rain-slicked Neo-Tokyo alleyway at midnight',
            'Volumetric Atmosphere': true,
            'Atmospheric Haze': '65',
            'Rain & Particle Density': '40',
            'Lighting Scheme': 'dramatic chiaroscuro with sharp rim light',
            'Artistic Post-Processing': true,
            'Render Enhancers': ['Unreal Engine 5.4 render', 'OctaneRender photorealism'],
            'Vignette Intensity': '30',
            'Enable Negative Restrictions': true,
          },
          uiCollapsedByElementId: {},
        });

        await db.variables.put({
          name: '#photorealistic_camera_preset',
          value: 'shot on Hasselblad H6D-100c, 100mm f/2.2, pristine studio optics, hyper-realistic sub-surface skin scattering',
          updatedAt: Date.now(),
        });
      }
    }
  }

  // Ensure sample images and generation runs exist for exploring gallery features
  const assetCount = await db.assets.count();
  if (assetCount === 0) {
    const { assets, runs } = generateSampleGalleryData(
      'prompt_cyberpunk_agent',
      'proj_cinematic_portraits',
      'Cinematic Character Portraits'
    );
    await db.runs.bulkAdd(runs);
    await db.assets.bulkAdd(assets);
  }
}
