# Architecture

The [editor](../editor/README.md) edits the menu file, and the [GPC engine](../src/README.md) builds and runs the script.

## Data flow

```text
Menu file → Editor → Generator → GPC script → Simulator → OLED pixels
                                      ↓
                                 Copy / download
```

## Boundaries

- The menu file is the source of truth for the document.
- The engine owns menu validation, OLED layout and menu behavior.
- The engine runs independently of the editor so it can be tested directly.
- Generation runs in a web worker so it does not block editing.
- The screen preview runs generated GPC through the simulator so menu behavior has one implementation.

## Files

The editor opens and saves JSON menu files and exports GPC scripts.
It also keeps the current menu in the browser's storage.
Generation and simulation run in the browser.
