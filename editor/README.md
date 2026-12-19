# Editor

The browser app for editing a menu file and previewing its generated GPC.

## Document

The [editor state](src/document/editor.ts) holds the file history and selection.
Its reducer applies document actions.
Menu items and canvas parts use the same history.
Selection uses paths into the file and does not create history entries.
The editor keeps incomplete files so the user can correct build problems.

## Components and settings

The [catalog](src/catalog/) reads properties from the generator's schemas and provides templates for new components.
The [settings](src/settings/) define how those properties are presented and translate field changes into file edits.

## Build and preview

The [build](src/build/) sends the menu file to a worker and ignores results from superseded requests.
It keeps the last successful script available when a build fails.
The [screen](src/screen/) runs the script in the simulator for preview and play.

## Design system

See the [primitives and tokens](src/design-system/README.md).
