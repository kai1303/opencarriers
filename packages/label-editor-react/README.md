# OpenCarriers Label Editor (React)

An optional controlled React component for the existing OpenCarriers label-template engine. It does not add UI dependencies to the shipping SDK or the labels package. The controls are source-owned, shadcn/ui-inspired React primitives using local typed variants, Tailwind v4 and scoped CSS tokens; they are not an official shadcn CLI-generated component set.

## Run the demo

From the repository root (Node 20+):

```sh
npm install
npm run dev:editor:react
```

To build the library and demo:

```sh
npm run build:editor:react
npm run build:editor:react:demo
```

## Embed

The package is currently source-only in this repository, not published to npm. After building it (or installing it from a local build), use:

```tsx
import { useState } from 'react';
import { LabelEditor, createExampleTemplate, exampleData } from '@opencarriers/label-editor-react';
import '@opencarriers/label-editor-react/styles.css';

export function ShippingLabelDesigner() {
  const [template, setTemplate] = useState(createExampleTemplate);
  const [data, setData] = useState<unknown>(exampleData);
  return <LabelEditor value={template} onChange={setTemplate}
    sampleData={data} onSampleDataChange={setData} />;
}
```

Props are typed; template edits are validated by `@opencarriers/labels`. `readOnly` disables edits; `onExport` can intercept template export; `onError` observes validation errors; `toolbarActions` accepts custom React content. Sample data should be JSON-serializable. All dimensions are millimetres. Template JSON and sample data remain separate.

The editor retains text, rectangle, line and barcode elements, drag positioning, selection, locks, template import/export and SVG, PNG, PDF and ZPL preview export. Edit primitives in `src/components/ui/primitives.tsx`; CSS tokens under `.os-editor` can be overridden by a host. Tailwind preflight is omitted and utilities are prefixed to reduce conflicts. React and the labels engine are externalized from the library bundle. The existing standalone HTML editor remains available.

## Status

Preview only: Code 128 B is encoded for printable ASCII. GS1-128, GS1 Data Matrix and QR are explicit placeholders. All exports remain watermarked and are not approved for shipping. The self-contained React 18 demo was tested in Chromium; the standard npm/Vite dependency build and full React declaration typecheck remain unverified here. No external API calls or sample data uploads are performed by the editor.

## Editor interaction upgrade

The controlled editor now supports eight edge/corner resize handles, optional grid overlays, snapping at 1/2/5 mm (Alt temporarily bypasses snapping), fit-width and 50–200% zoom, layer reordering, duplicate/delete and undo/redo. Moving/resizing uses a transient preview and commits once on pointer release; pointer cancellation or Escape discards the gesture. All coordinates remain in millimetres regardless of zoom. Locked elements cannot be moved, resized, deleted or duplicated by ordinary editor commands; locking is an editor safeguard, not carrier compliance enforcement.

Keyboard shortcuts apply within the editor, not inside form fields:

| Shortcut | Action |
| --- | --- |
| Ctrl/Cmd + Z | Undo |
| Ctrl/Cmd + Shift + Z or Ctrl/Cmd + Y | Redo |
| Ctrl/Cmd + D | Duplicate selected element |
| Delete / Backspace | Delete selected element |
| Arrow keys | Move selected element by 1 mm |
| Shift + arrow keys | Move selected element by 10 mm |
| Escape | Cancel gesture / clear selection |

History holds up to 100 committed edits; new edits discard redo history. External template replacement clears local history. The host should synchronously accept `onChange` into React state and treat templates as immutable. Use `initialGridSize` (1, 2 or 5) and `initialSnap` to configure initial snapping. These UI settings are not part of the portable label format.

The pure geometry and history model has regression tests under `tests/editor-model.test.mjs`. Browser smoke tests exercise the self-contained React demo. The normal Vite dependency build remains to be verified.

### Carrier template library

The editor includes seven original editable preview layouts grouped by carrier. Choose a preset, then select **Load template**; Undo restores the prior layout. Existing sample data remains unchanged. Built-in layouts are not carrier-approved, do not contain carrier logos or real tracking numbers, and are not suitable for production. Australia Post layouts are simplified interpretations of published examples; ParcelPoint and SEKO layouts are workflow-inspired illustrations, not replicas. Source links are shown in the editor. For operational labels use the carrier API or a separately approved renderer/template. Exact A6 is 105 × 148 mm; 4 × 6 inches is 101.6 × 152.4 mm.

```tsx
import { LabelEditor, builtInLabelPresets } from '@opencarriers/label-editor-react';

<LabelEditor value={template} onChange={setTemplate}
  presets={builtInLabelPresets.filter(p => p.carrier === 'australia-post')} />
```

Pass your own `readonly LabelPreset[]` to replace the built-ins, or `[]` to hide the selector. `createPresetTemplate(id)` returns an independent editable copy. Template versions identify OpenCarriers preview revisions, not carrier API or specification versions. No third-party images or downloaded customer labels are bundled.

## Offline demo and preview exports

Open `demo/offline.html` in a modern desktop browser; it contains React 18, the editor, the label engine and all styles. No internet access or installation is required. Third-party runtime notices are embedded and provided separately. The source-based Vite single-file build is available as `npm run build:editor:offline` (requires npm dependencies).

Choose SVG, PNG, PDF or ZPL in the toolbar and select 203 or 300 dpi. PNG, PDF and ZPL use browser canvas rasterization; the PDF has the template's physical page size and the ZPL embeds a monochrome raster. SVG remains vector. These are preview documents, not carrier-certified labels; no physical printer or scanner has been tested. Unsupported barcode formats remain visible placeholders. The preview watermark is deliberately retained and may obstruct scanning.

`tests/browser/editor_smoke.py` exercises the offline demo using Python Playwright (install Playwright and Chromium, or set `CHROMIUM_PATH`). The demo is a snapshot of the React source transpiled with locally available React 18.2 runtime and scoped CSS; the normal Vite output is not yet verified.
