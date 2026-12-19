# 04 - Mini Structure Editor and Star System

## 1. The Problem Solved

When testing and running prompts (e.g. while generating images in Midjourney or running LLM completions), switching back and forth into the full editor with dozens of structural blocks, drag handles, and configuration cards is cumbersome.

The user frequently only wants to tweak **2 or 3 critical parameters** (e.g. changing the "Lighting" dropdown, adjusting the "Weight" slider, or editing the "Subject" textbox) and instantly copy the updated prompt.

The **Star System** and **Mini Structure Editor** solve this directly.

---

## 2. The Star System

In the main structural editor (`StructuralElementCard.tsx`):
- **Starring Dynamic Controls**: When hovering over any dynamic control (`select`, `slider`, `toggle`, `text`), a star icon appears on the right edge. Clicking the star marks it as a favorite (`starredControls[elementId]: string[]`).
- **Starring Text Boxes**: A floating star icon appears at the top right of the textarea card. Clicking it marks the entire element content box as a favorite (`starredTextBoxes: string[]`).
- Star states persist per prompt (`promptUIStates[promptId]`).

---

## 3. The Mini Structure Editor (`MiniStructureEditor.tsx`)

Rendered inside the Direct Use Preview panel of the Project Browser:
- **Filtered View**: Only displays structural elements that contain at least one starred control or a starred text box. Elements without starred items are hidden.
- **Compact UI**:
  - Compact header with element title, collapse button, and on/off switch.
  - Controls are rendered inline in a tight, compact format.
  - Non-starred controls in that element are excluded to prevent clutter.
- **Quick Reversion**:
  - Shows reset buttons (`RotateCcw`) next to modified controls and textboxes to restore them to the saved version values.
- **Variable Handling**:
  - Displays variable link badges if bound.
  - Allows temporary unlinking from the mini editor so test tweaks don't immediately overwrite the global variable.

---

## 4. Direct Use Panel (`MiniPreviewPanel.tsx`)

Combines the Mini Structure Editor with the Live Preview:
- **Layout Modes**:
  - `vertical`: Mini editor on top, live prompt preview below.
  - `horizontal`: Side-by-side comparison.
  - `hidden`: Maximizes the mini editor; hides the text preview and provides a 1-click `Copy Prompt` button.
- Real-time reactivity: Changing any slider or dropdown in the Mini Editor instantly updates the live prompt text.
