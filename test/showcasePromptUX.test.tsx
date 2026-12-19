import { describe, it, expect, beforeEach } from 'vitest';
import { parseControlSyntax, renderPrompt } from '../src/utils/syntaxParser';
import { usePromptStore } from '../src/stores/promptStore';

describe('Showcase Professional AI Prompt & Field Types UX', () => {
  const showcaseElements = [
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

  const defaultVariables = {
    '#photorealistic_camera_preset': 'shot on Hasselblad H6D-100c, 100mm f/2.2, pristine studio optics, hyper-realistic sub-surface skin scattering',
  };

  beforeEach(() => {
    usePromptStore.setState({
      activePromptId: 'prompt_cyberpunk_agent',
      structure: showcaseElements,
      controlValues: {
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
      starredControls: {
        'elem_subject_identity': ['Subject', 'Pose & Angle', 'Accent Luminescence'],
        'elem_wardrobe_materials': ['Material Details'],
        'elem_environment_atmosphere': ['Volumetric Atmosphere', 'Atmospheric Haze'],
        'elem_post_processing_fx': ['Artistic Post-Processing'],
      },
      starredTextBoxes: [],
      collapsedCards: {},
      temporarilyUnlinkedElements: [],
      variables: defaultVariables,
      previewMode: 'clean',
    });
  });

  it('correctly discovers all 7 distinct field & syntax types across the showcase blocks', () => {
    const allFoundTypes = new Set<string>();

    for (const elem of showcaseElements) {
      const parsed = parseControlSyntax(elem.content);
      for (const ctrl of parsed) {
        allFoundTypes.add(ctrl.element.type);
      }
      if (elem.content.includes('#')) {
        allFoundTypes.add('variable_reference');
      }
    }

    // Verify all field types exist: text, select, slider, toggle, multiselect, random, variable_reference
    expect(allFoundTypes.has('text')).toBe(true);
    expect(allFoundTypes.has('select')).toBe(true);
    expect(allFoundTypes.has('slider')).toBe(true);
    expect(allFoundTypes.has('toggle')).toBe(true);
    expect(allFoundTypes.has('multiselect')).toBe(true);
    expect(allFoundTypes.has('random')).toBe(true);
    expect(allFoundTypes.has('variable_reference')).toBe(true);
  });

  it('renders the complete master prompt substituting controls, arrays, and variables', () => {
    const rendered = usePromptStore.getState().getRenderedPrompt();

    // Contains text field
    expect(rendered).toContain('an enigmatic cyber-archaeologist wearing neural augments');
    // Contains select field
    expect(rendered).toContain('striking three-quarter portrait staring directly into lens');
    // Contains random field
    expect(rendered).toContain('neon cyan & amber gold');
    // Contains multiselect field joined with comma
    expect(rendered).toContain('carbon fiber weave, tactical nylon straps');
    // Contains slider field
    expect(rendered).toContain('65% volumetric fog');
    // Contains variable substitution
    expect(rendered).toContain('shot on Hasselblad H6D-100c, 100mm f/2.2');
    // Contains post-processing toggle content
    expect(rendered).toContain('Unreal Engine 5.4 render, OctaneRender photorealism');
    // Contains negative prompt
    expect(rendered).toContain('--no cartoon, 3D render');
  });

  it('honors conditional toggle exclusions when toggles are turned off', () => {
    // Disable Negative Restrictions & Volumetric Atmosphere
    usePromptStore.getState().setControlValue('Enable Negative Restrictions', false);
    usePromptStore.getState().setControlValue('Volumetric Atmosphere', false);

    const rendered = usePromptStore.getState().getRenderedPrompt();

    // Negative prompt should be completely omitted
    expect(rendered).not.toContain('--no cartoon');
    // Volumetric fog should be excluded because parent toggle is false
    expect(rendered).not.toContain('volumetric fog');
    // Subject should remain intact
    expect(rendered).toContain('an enigmatic cyber-archaeologist');
  });

  it('allows dynamic modification of multiselect tags and random choices', () => {
    // Change multiselect tags
    usePromptStore.getState().setControlValue('Material Details', [
      'weathered brass filigree',
      'micro-circuit inlays',
      'scratched titanium plating',
    ]);
    // Change random choice
    usePromptStore.getState().setControlValue('Accent Luminescence', 'emerald green & bismuth bronze');

    const rendered = usePromptStore.getState().getRenderedPrompt();

    expect(rendered).toContain('weathered brass filigree, micro-circuit inlays, scratched titanium plating');
    expect(rendered).toContain('emerald green & bismuth bronze');
    expect(rendered).not.toContain('carbon fiber weave');
  });
});
