export type Expression =
  | { readonly kind: "token"; readonly text: string }
  | { readonly kind: "parenthesized"; readonly inner: Expression }
  | { readonly kind: "call"; readonly name: string; readonly arguments: readonly Expression[] }
  | { readonly kind: "index"; readonly name: string; readonly indexes: readonly Expression[] }
  | { readonly kind: "prefix"; readonly operator: string; readonly operand: Expression }
  | { readonly kind: "postfix"; readonly operator: string; readonly operand: Expression }
  | {
      readonly kind: "binary";
      readonly operator: string;
      readonly left: Expression;
      readonly right: Expression;
    }
  | {
      readonly kind: "assignment";
      readonly operator: string;
      readonly target: Expression;
      readonly value: Expression;
    }
  | {
      readonly kind: "conditional";
      readonly test: Expression;
      readonly consequent: Expression;
      readonly alternate: Expression;
    };

export type ListValue =
  | Expression
  | {
      readonly kind: "list";
      readonly items: readonly ListValue[];
      readonly isBrokenInSource: boolean;
    };

export interface Declarator {
  readonly name: string;
  readonly size: Expression | null;
  readonly value: Expression | null;
}

export interface Case {
  readonly test: Expression | null;
  readonly body: readonly Statement[];
  readonly hasBlankLineBefore: boolean;
}

export type StatementBody =
  | { readonly kind: "expression"; readonly expression: Expression }
  | { readonly kind: "block"; readonly body: readonly Statement[] }
  | { readonly kind: "empty" }
  | { readonly kind: "declaration"; readonly declarators: readonly Declarator[] }
  | {
      readonly kind: "if";
      readonly test: Expression;
      readonly consequent: Statement;
      readonly alternate: Statement | null;
    }
  | { readonly kind: "while"; readonly test: Expression; readonly body: Statement }
  | { readonly kind: "do"; readonly test: Expression; readonly body: Statement }
  | {
      readonly kind: "for";
      readonly initial: readonly Expression[];
      readonly test: Expression | null;
      readonly update: readonly Expression[];
      readonly body: Statement;
    }
  | { readonly kind: "switch"; readonly discriminant: Expression; readonly cases: readonly Case[] }
  | { readonly kind: "jump"; readonly keyword: string }
  | { readonly kind: "return"; readonly value: Expression | null };

export type Statement = StatementBody & { readonly hasBlankLineBefore: boolean };

export interface EnumMember {
  readonly name: string;
  readonly value: Expression | null;
}

export type TopLevelBody =
  | { readonly kind: "define"; readonly name: string; readonly value: Expression }
  | {
      readonly kind: "enum";
      readonly members: readonly EnumMember[];
    }
  | {
      readonly kind: "const";
      readonly type: string;
      readonly name: string;
      readonly dimensions: number;
      readonly value: ListValue;
    }
  | { readonly kind: "data"; readonly values: readonly Expression[] }
  | { readonly kind: "remap"; readonly from: Expression; readonly to: Expression }
  | { readonly kind: "unmap"; readonly target: Expression }
  | { readonly kind: "variables"; readonly declarators: readonly Declarator[] }
  | { readonly kind: "section"; readonly keyword: string; readonly body: readonly Statement[] }
  | {
      readonly kind: "function";
      readonly name: string;
      readonly parameters: readonly string[];
      readonly body: readonly Statement[];
    }
  | {
      readonly kind: "combo";
      readonly keyword: string;
      readonly name: string;
      readonly body: readonly Statement[];
    };

export type TopLevel = TopLevelBody & { readonly hasBlankLineBefore: boolean };
