export const LIBRARY_ANCHORS = {
  defaultLoop:
    /for \(scratch_second = 0; scratch_second < SETTING_COUNT; scratch_second\+\+\)\s+setting\[scratch_second\] = ITEMS_DEFAULT\[scratch_second\];/,
  meterCells: "METER_CELLS",
  idleReset: "if (get_ival(BUTTON_ANY_MENU)) idle_time = 0;",
  shouldRepeatSelect: "should_repeat_select()",
  buttonPrefix: "BUTTON_",
  dirtyingCode: /\bis_dirty = TRUE|\bclose_menu\(|\bwake_status\(/,
} as const;
