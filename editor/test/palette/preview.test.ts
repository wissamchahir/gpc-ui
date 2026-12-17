import assert from "node:assert/strict";
import { test } from "node:test";
import { createEditorState, readSelectedPath, reduceEditor } from "../../src/document/editor.ts";
import { listChoiceGroups } from "../../src/palette/choices.ts";
import { createPreview } from "../../src/palette/preview.ts";
import { SAMPLE_FILE } from "../fixture.ts";

test("each preview places the same part that the editor adds", () => {
  const state = createEditorState(SAMPLE_FILE);
  const choices = listChoiceGroups(SAMPLE_FILE, ["status"]).flatMap(({ items }) => items);
  for (const choice of choices) {
    const preview = createPreview(SAMPLE_FILE, choice);
    const added = reduceEditor(state, choice.action);
    assert.deepEqual(preview?.path, ["status", "parts", 1]);
    assert.deepEqual(preview?.path, readSelectedPath(added.selection));
    assert.deepEqual(preview?.file, added.history.present);
  }
});
