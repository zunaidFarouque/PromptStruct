import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { TopBar } from '../src/components/navigation/TopBar';
import { useUIStore } from '../src/stores/uiStore';

describe('UI Panels & View Switching UX', () => {
  beforeEach(() => {
    // Reset store to known state
    useUIStore.setState({
      primaryView: 'browser',
      showProjectsPanel: true,
      showPromptsPanel: true,
      showDirectUseMiniEditor: true,
      showDirectUsePreview: true,
      showStudioPreview: true,
      showMiniGallery: true,
      showGalleryFilters: true,
    });
  });

  it('renders the TopBar with view switches and panel toggles', () => {
    render(<TopBar />);

    expect(screen.getByText('Quick-Use & Browser')).toBeDefined();
    expect(screen.getByText('Full Studio')).toBeDefined();
    expect(screen.getByText('Gallery')).toBeDefined();
  });

  it('switches primary view when clicking view tabs', () => {
    render(<TopBar />);

    const studioBtn = screen.getByTitle('Full drag-and-drop structural elements editor');
    fireEvent.click(studioBtn);
    expect(useUIStore.getState().primaryView).toBe('studio');

    const galleryBtn = screen.getByTitle('Visual gallery of all generated image runs');
    fireEvent.click(galleryBtn);
    expect(useUIStore.getState().primaryView).toBe('gallery');

    const browserBtn = screen.getByTitle('Browse projects and quickly tweak starred prompt variables');
    fireEvent.click(browserBtn);
    expect(useUIStore.getState().primaryView).toBe('browser');
  });

  it('toggles panels on and off from the TopBar buttons in browser view', () => {
    render(<TopBar />);

    // Toggle Projects Sidebar
    const toggleProjectsBtn = screen.getByTitle('Hide Projects Sidebar');
    fireEvent.click(toggleProjectsBtn);
    expect(useUIStore.getState().showProjectsPanel).toBe(false);

    // Toggle Prompts List
    const togglePromptsBtn = screen.getByTitle('Hide Prompts List');
    fireEvent.click(togglePromptsBtn);
    expect(useUIStore.getState().showPromptsPanel).toBe(false);

    // Toggle Quick-Use Variables
    const toggleMiniEditorBtn = screen.getByTitle('Hide Quick-Use Variables');
    fireEvent.click(toggleMiniEditorBtn);
    expect(useUIStore.getState().showDirectUseMiniEditor).toBe(false);

    // Toggle Preview
    const togglePreviewBtn = screen.getByTitle('Hide Output Preview');
    fireEvent.click(togglePreviewBtn);
    expect(useUIStore.getState().showDirectUsePreview).toBe(false);

    // Toggle Mini Gallery
    const toggleGalleryBtn = screen.getByTitle('Hide Results Mini-Gallery');
    fireEvent.click(toggleGalleryBtn);
    expect(useUIStore.getState().showMiniGallery).toBe(false);
  });

  it('persists panel toggle state updates in UI store', () => {
    const { toggleProjectsPanel } = useUIStore.getState();
    expect(useUIStore.getState().showProjectsPanel).toBe(true);

    toggleProjectsPanel();
    expect(useUIStore.getState().showProjectsPanel).toBe(false);

    toggleProjectsPanel();
    expect(useUIStore.getState().showProjectsPanel).toBe(true);
  });
});
