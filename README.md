# EasyEDA Dark

A configurable dark theme for the [EasyEDA Standard](https://easyeda.com/editor) editor, as a Chromium extension (Vivaldi, Chrome, Edge, Brave).

Dark Reader did not darken the EasyEDA editor, so this extension does it directly, tuned to the editor's structure.

## What it does

- **Interface (outer area):** inverts menus, toolbars, panels and dialogs to a dark gray (`#212121` by default).
- **Canvas (drawing area):** not inverted. Like Dark Reader's Dynamic mode, every color in the drawing keeps its hue and saturation and only its lightness changes. Dark colors get lighter, black becomes near-white and white becomes the background. Blues are shifted slightly toward azure so they do not look purple on a dark background.
- **Drawings stay untouched:** the canvas is recolored with generated CSS rules only. No drawing attribute is changed, so nothing reaches the saved file.
- **Hides the "Online Chat" button.**

## Settings

Click the extension icon to open the settings popup. Changes apply live and are saved in the browser (`chrome.storage.sync`).

| Section | Options |
|---|---|
| Global | On/off |
| Interface | On/off, background shade, brightness, contrast, saturation, sepia, grayscale |
| Canvas | On/off, background color, grid color, line lightness, brightness, contrast, saturation, sepia, grayscale |
| Other | Hide "Online Chat" button |

Each section has its own reset button, plus "Reset all".

Defaults: interface shade 87 (`#212121`), canvas background `#212121`, grid `#3b3b3b`, line lightness 72%.

## Install

1. Download or clone this repository.
2. Open `chrome://extensions` (in Vivaldi: `vivaldi://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the repository folder.
5. If Dark Reader is installed, disable it for `easyeda.com`.
6. Reload the EasyEDA editor.

## Files

| File | Purpose |
|---|---|
| `manifest.json` | Extension manifest (MV3) |
| `settings.js` | Default settings, load and save |
| `content.js` | Theme: interface filter and canvas color conversion |
| `popup.html`, `popup.css`, `popup.js` | Settings popup |
| `icons/` | Extension icons |

## Limits

- Built for **EasyEDA Standard** (the schematic editor). EasyEDA Pro and the PCB editor were not tested.
- It depends on the editor's page structure (`#main`, `iframe.editframe`, `svg#root`). If EasyEDA changes it, the selectors in `content.js` need updating.
