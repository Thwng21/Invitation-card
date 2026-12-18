import type { DesignDocumentInput } from '../design-document.schema.js';

/**
 * Test fixture modelled on a real template concept ("Aurelia" — botanical
 * letterpress wedding card, A6 folded). Used only by specs.
 */
export function aureliaWeddingTemplate(): DesignDocumentInput {
  return {
    schemaVersion: 1,
    kind: 'card',
    canvas: { unit: 'mm', width: 105, height: 148, bleed: 3, safeMargin: 6, fold: 'none', printDpi: 300 },
    tokens: {
      colors: { paper: '#F4EFE6', ink: '#2E3A2F', gold: '#B08D57' },
      fonts: {
        display: { family: 'Cormorant Garamond', weight: 500, style: 'italic' },
        body: { family: 'Be Vietnam Pro', weight: 400, style: 'normal' },
      },
      palettes: [{ id: 'dusk', name: 'Dusk', colors: { paper: '#EDE6F2', ink: '#2B2340', gold: '#A98B6B' } }],
    },
    fields: [
      { key: 'bride', label: 'Cô dâu', type: 'name', required: true, defaultValue: 'Thu Hà' },
      { key: 'groom', label: 'Chú rể', type: 'name', required: true, defaultValue: 'Minh Quân' },
      { key: 'date', label: 'Ngày cưới', type: 'date', required: true },
    ],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: { type: 'solid', color: 'token:paper' },
        layers: [
          {
            id: 'botanical-frame',
            type: 'decor',
            assetId: 'asset_botanical',
            x: 0,
            y: 0,
            width: 105,
            height: 148,
            recolor: { ink: 'token:gold' },
            finish: 'gold-foil',
          },
          {
            id: 'names',
            type: 'text',
            text: 'Thu Hà & Minh Quân',
            fieldKey: 'bride',
            x: 10,
            y: 60,
            width: 85,
            height: 20,
            style: { fontToken: 'display', fontSize: 22, color: 'token:ink' },
            editable: {
              content: true,
              position: false,
              size: false,
              rotation: false,
              opacity: false,
              visibility: false,
              remove: false,
              style: { fonts: ['Cormorant Garamond', 'Playfair Display'], colors: 'palette', fontSize: { min: 16, max: 28 } },
            },
          },
          {
            id: 'portrait',
            type: 'image',
            assetId: null,
            placeholder: 'Ảnh cưới',
            x: 27.5,
            y: 90,
            width: 50,
            height: 45,
            mask: { shape: 'arch' },
            editable: {
              content: true,
              position: true,
              size: false,
              rotation: false,
              opacity: false,
              visibility: true,
              remove: true,
            },
          },
        ],
      },
    ],
    editable: {
      addLayers: ['decor', 'text'],
      maxUserLayers: 2,
      backgrounds: false,
      palette: 'curated',
      typography: 'none',
      curatedFonts: [],
    },
  };
}
