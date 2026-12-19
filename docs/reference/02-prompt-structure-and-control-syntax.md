# 02 - Prompt Structure and Control Syntax

## 1. Structural Elements Engine

Prompts in PromptStruct are built as a sequence of **Structural Elements**. Each element represents a distinct section of a prompt (e.g. `Subject`, `Environment`, `Art Style`, `Lighting`, `Camera Specs`, `Negative Prompts`).

### Element Capabilities
- **Ordering**: Reordered via drag-and-drop handles using `@dnd-kit`.
- **Enabling / Disabling**: Toggle switch on each element card (`enabled: boolean`). When disabled, its content is excluded from the rendered prompt without deleting it.
- **Auto-Remove Empty Lines**: Setting (`autoRemoveEmptyLines: boolean`) that removes redundant blank lines from final output when controls produce empty strings.
- **Card Collapsing**: Independent fold/unfold toggles for the text editor and dynamic control panel on each card.
- **Variable Binding**: Elements can link to a global variable. When linked, the content reflects the shared variable value. Users can also click "Temporarily Unlink" to make one-off edits without mutating the global variable.

---

## 2. Dynamic Control Syntax

Inside any structural element's text content, users write embedded control directives using double braces: `{{...}}`.

### Supported Control Types

| Control Type | Syntax Template | Example | Behavior |
| :--- | :--- | :--- | :--- |
| **Text** | `{{text:Name:Default}}` | `{{text:Subject:Cyberpunk hacker}}` | Renders a single-line input field. When replaced, substitutes the input string into the prompt. |
| **Select (Dropdown)** | `{{select:Name:Opt1\|Opt2\|Opt3}}` | `{{select:Mood:Cinematic\|Eerie\|Vibrant}}` | Renders a dropdown menu with pipe-delimited options. First option is default. |
| **Slider (Numeric)** | `{{slider:Name:Default:Min:Max}}` | `{{slider:Weight:70:0:100}}` | Renders a numeric slider with integer range. If Min/Max are omitted, defaults to 0-100. |
| **Toggle (Block)** | `{{toggle:Name}}...{{/toggle:Name}}` | `{{toggle:VolumetricLighting}}--volumetric-lighting high{{/toggle:VolumetricLighting}}` | Renders an ON/OFF switch. If ON, the inner text is rendered; if OFF, the block is completely omitted. |

### Nested Controls inside Toggle Blocks
Toggle blocks can contain other controls:
```text
{{toggle:WeatherConditions}}
In the middle of {{select:WeatherType:heavy rain|snowstorm|dense fog}}, with {{slider:Intensity:80:10:100}}% intensity.
{{/toggle:WeatherConditions}}
```
- If `WeatherConditions` is switched off, neither the text nor the nested dropdown and slider output will appear in the rendered prompt.
- The UI control panel shows the nested controls indented under the toggle control.

### Control De-duplication & Shared Controls
If multiple elements (or multiple locations in one element) define the same control name (e.g. `{{select:Lighting:Warm|Cold}}` appears in two places):
- The parser deduplicates them by name.
- A single UI widget controls all occurrences simultaneously.

---

## 3. Parsing & Rendering Pipeline

```mermaid
flowchart TD
    A["Raw Element Content"] --> B["parseControlSyntax()"]
    B --> C["Extract Toggle Blocks"]
    B --> D["Extract Inline Controls (text, select, slider)"]
    B --> E["Extract Nested Controls inside Toggles"]
    B --> F["Deduplicate Controls by Name"]
    
    A & F & G["Global Control Values State"] --> H["renderPrompt()"]
    H --> I["Process Toggles (Substitute content or empty string)"]
    I --> J["Substitute Dynamic Controls with current values"]
    J --> K["sanitizeElementContent() (strip empty lines if enabled)"]
    K --> L["Final Rendered Prompt Output"]
```

### Preview Modes
- **Clean Mode**: Dynamic syntax is stripped, values are evaluated, empty lines are trimmed. This is what gets copied to clipboard for use with Midjourney, Stable Diffusion, ChatGPT, Claude, etc.
- **Raw Mode**: Shows the raw syntax strings intact for debugging or template editing.
