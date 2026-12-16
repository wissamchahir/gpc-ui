import type { ItemKey } from "../../catalog/kinds.ts";
import type { Choice } from "./choice.ts";
import type { ShowWhen } from "./show-when.ts";

type Base = {
  readonly key: string;
  readonly label: string;
  readonly description: string;
  readonly showWhen?: ShowWhen;
};

export type Field = Base &
  (
    | { readonly control: "text"; readonly placeholder: string }
    | { readonly control: "paragraph"; readonly placeholder: string }
    | { readonly control: "variable"; readonly placeholder: string }
    | {
        readonly control: "number";
        readonly placeholder: string;
        readonly suffix?: string;
        readonly minimum?: number;
        readonly maximum?: number;
        readonly step?: number;
      }
    | {
        readonly control: "duration";
        readonly unit: "seconds" | "milliseconds";
        readonly placeholder: string;
        readonly minimum?: number;
        readonly maximum?: number;
        readonly step?: number;
      }
    | {
        readonly control: "range";
        readonly minimumKey: string;
        readonly maximumKey: string;
        readonly placeholders: readonly [string, string];
      }
    | { readonly control: "unit"; readonly suggestions: readonly string[] }
    | { readonly control: "decimals" }
    | {
        readonly control: "segmented";
        readonly options: readonly Choice[];
        readonly fallback: string;
      }
    | { readonly control: "select"; readonly options: readonly Choice[]; readonly fallback: string }
    | { readonly control: "switch" }
    | { readonly control: "option"; readonly listKey: string }
    | { readonly control: "options"; readonly listKey: string }
    | { readonly control: "settings"; readonly maximum: number; readonly addLabel: string }
    | {
        readonly control: "list";
        readonly itemLabel: string;
        readonly placeholders: readonly string[];
        readonly addLabel: string;
      }
    | { readonly control: "pixels"; readonly width: number; readonly height: number }
    | { readonly control: "icon" }
    | { readonly control: "anchor"; readonly fallback: string }
    | { readonly control: "button"; readonly fallback: string }
    | { readonly control: "screen"; readonly placeholder: string; readonly kindKey?: ItemKey }
    | {
        readonly control: "pair";
        readonly labels: readonly [string, string];
        readonly placeholders: readonly [string, string];
      }
    | { readonly control: "table"; readonly rowsKey: string }
    | { readonly control: "tiles" }
    | { readonly control: "pages" }
    | { readonly control: "wording" }
    | { readonly control: "buttonMap" }
    | { readonly control: "profiles" }
  );
