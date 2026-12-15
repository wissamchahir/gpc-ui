export const PURE_BUILTINS: ReadonlySet<string> = new Set([
  "get_ival",
  "get_val",
  "get_lval",
  "event_press",
  "event_release",
  "abs",
  "min",
  "max",
  "clamp",
  "get_rtime",
  "test_bit",
  "get_bits",
  "get_ptime",
  "get_brtime",
]);
export const MACHINE_READS: ReadonlySet<string> = new Set(["get_val"]);
export const LVALUE_BUILTINS: ReadonlySet<string> = new Set(["set_bit", "clear_bit", "set_bits"]);
export const BARRIER_CALLS: ReadonlySet<string> = new Set(["wait", "call"]);
export const MINIMUM_BUILTIN = "min";
export const MAXIMUM_BUILTIN = "max";
export const RANDOM_BUILTIN = "random";
