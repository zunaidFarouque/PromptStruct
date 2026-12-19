import { describe, it, expect, beforeEach } from 'vitest';
import { useUIStore } from '../src/stores/uiStore';

describe('Mobile Drill-Down Stack Navigation UX', () => {
  beforeEach(() => {
    useUIStore.setState({
      primaryView: 'browser',
      mobileBrowserStage: 'projects',
    });
  });

  it('starts at "projects" stage by default on mobile', () => {
    expect(useUIStore.getState().mobileBrowserStage).toBe('projects');
  });

  it('advances down the navigation stack to "prompts" and "quick-use"', () => {
    const { setMobileBrowserStage } = useUIStore.getState();

    // User selects a project
    setMobileBrowserStage('prompts');
    expect(useUIStore.getState().mobileBrowserStage).toBe('prompts');

    // User selects a prompt
    setMobileBrowserStage('quick-use');
    expect(useUIStore.getState().mobileBrowserStage).toBe('quick-use');

    // User navigates back up the stack
    setMobileBrowserStage('prompts');
    expect(useUIStore.getState().mobileBrowserStage).toBe('prompts');

    setMobileBrowserStage('projects');
    expect(useUIStore.getState().mobileBrowserStage).toBe('projects');
  });
});
