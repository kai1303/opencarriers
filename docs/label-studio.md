# Label Studio

The label template specification is independent of carrier API versions and editor technology. A template stores a schema version, template revision, optional carrier/API/specification version metadata, dimensions in millimetres and ordered elements. Geometry is editable; locked flags are UI conveniences, not security or carrier compliance enforcement. Use a new revision when a template changes. The starter does not enforce revision immutability or supply persistence.

```ts
import { defineTemplate, generateLabel, svgPreviewEngine } from '@opencarriers/labels';
const template = defineTemplate({
  schemaVersion: '1.0', id: 'warehouse.label', name: 'Warehouse label',
  version: '1.0.0', width: 100, height: 150,
  elements: [{id:'recipient',type:'text',x:5,y:10,width:90,height:10,
    fontSize:4,value:{path:'recipient.name'}}]
});
const svg = await generateLabel(template, {recipient:{name:'Example'}}, svgPreviewEngine);
```

`generateLabel` passes a validated, resolved document to a caller-supplied `LabelEngine<R>`; the engine controls the output type and format. The included SVG engine clips text to its element bounds and renders barcode placeholders with a prominent preview watermark. It is intentionally not shippable. Real renderers must handle font sizing, text overflow, barcode symbology, quiet zones, print resolution and carrier-specific rules. For carrier generation, preserve the native PDF/ZPL document instead of editing it.

## Australia Post integration

A consumer can adapt a template engine into the existing core `LabelRenderer<M>` by mapping `PreparedLabels<M>` into template data for each parcel, calling `generateLabel`, then wrapping the result in a `ShippingLabel` with `source: 'custom'` and the original shipment reference. Do not guess routing/barcode data; use the carrier metadata provided at shipment creation. The `customLabels.prepare` call creates a shipment and changes its label-generation mode; do not call it just to preview an editor template. Use synthetic data in the editor. Before operational use, use a carrier-approved template/renderer and enforce compatibility with its API/product and label specification revision. See `docs/labels.md`.

## Editor

Open the built `packages/label-editor/studio.html` in a modern browser, or serve it using your own local static web server. Edit the template, drag elements, change dimensions and properties, lock individual elements, use sample JSON, and export/import the portable template. Export SVG produces a preview only. Template export excludes sample data. No network requests, carrier calls, automatic cloud storage, or real shipment creation occur in this editor. No undo, image element, drag-resize handles, or browser persistence in this starter.

The editor is assembled from `index.html` and the compiled shared TypeScript engine by `build.mjs`. Use `npm run build:editor` after modifying the engine or editor. The browser UI has not been run interactively in the build environment (navigation policy blocked the local page); the shared engine is covered by Node tests.
