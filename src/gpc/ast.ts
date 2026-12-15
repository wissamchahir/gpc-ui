import type { Reference } from "../simulator/program.ts";

export interface Position {
  line: number;
  column: number;
}

export type Expression =
  | ({ kind: "number"; value: number } & ExpressionBase)
  | ({ kind: "string"; value: string } & ExpressionBase)
  | ({ kind: "identifier"; name: string } & ExpressionBase)
  | ({ kind: "index"; name: string; index: Expression[] } & ExpressionBase)
  | ({ kind: "call"; name: string; argumentList: Expression[] } & ExpressionBase)
  | ({ kind: "unary"; operator: string; expression: Expression } & ExpressionBase)
  | ({
      kind: "update";
      operator: "++" | "--";
      isPrefix: boolean;
      target: Expression;
    } & ExpressionBase)
  | ({ kind: "binary"; operator: string; left: Expression; right: Expression } & ExpressionBase)
  | ({
      kind: "conditional";
      condition: Expression;
      whenTrue: Expression;
      whenFalse: Expression;
    } & ExpressionBase)
  | ({ kind: "assign"; operator: string; target: Expression; value: Expression } & ExpressionBase)
  | ({ kind: "sizeof"; operand: Expression | string } & ExpressionBase)
  | ({ kind: "address"; operand: Expression } & ExpressionBase);

interface ExpressionBase extends Position {
  isParenthesized?: boolean;
  reference?: Reference;
}

export type Statement =
  | ({ kind: "block"; body: Statement[] } & Position)
  | ({ kind: "if"; condition: Expression; then: Statement; otherwise: Statement | null } & Position)
  | ({ kind: "while"; condition: Expression; body: Statement } & Position)
  | ({ kind: "do"; condition: Expression; body: Statement } & Position)
  | ({
      kind: "for";
      initializers: Expression[];
      condition: Expression | null;
      step: Expression[];
      body: Statement;
    } & Position)
  | ({ kind: "switch"; expression: Expression; cases: SwitchCase[] } & Position)
  | ({ kind: "break" } & Position)
  | ({ kind: "continue" } & Position)
  | ({ kind: "return"; value: Expression | null } & Position)
  | ({ kind: "expression"; expression: Expression } & Position)
  | ({ kind: "declaration"; declaration: VariableDeclaration } & Position)
  | ({ kind: "empty" } & Position);

export interface SwitchCase extends Position {
  value: Expression | null;
  body: Statement[];
}

export interface VariableItem extends Position {
  name: string;
  size: Expression | null;
  initializer: Expression | null;
  isArray: boolean;
}
export interface VariableDeclaration extends Position {
  items: VariableItem[];
}

export type ConstantType =
  | "int8"
  | "uint8"
  | "int16"
  | "uint16"
  | "int32"
  | "string"
  | "image"
  | "ps5adt";

export type ConstantValue = Expression | ConstantValue[];

export interface EnumMember extends Position {
  name: string;
  value: Expression | null;
}

export interface FunctionParameter extends Position {
  name: string;
}

export type TopLevel =
  | ({ kind: "define"; name: string; value: Expression } & Position)
  | ({
      kind: "enum";
      members: EnumMember[];
    } & Position)
  | ({
      kind: "const";
      type: ConstantType;
      deprecatedType: string | null;
      name: string;
      dimensions: number;
      value: ConstantValue;
      isSizeGiven: boolean;
    } & Position)
  | ({ kind: "data"; values: Expression[] } & Position)
  | ({ kind: "remap"; from: Expression; to: Expression } & Position)
  | ({ kind: "unmap"; target: Expression } & Position)
  | ({ kind: "variable"; declaration: VariableDeclaration } & Position)
  | ({ kind: "init"; body: Statement[] } & Position)
  | ({ kind: "main"; body: Statement[] } & Position)
  | ({
      kind: "function";
      name: string;
      parameters: FunctionParameter[];
      body: Statement[];
    } & Position)
  | ({ kind: "combo"; name: string; isFast: boolean; body: Statement[] } & Position);
