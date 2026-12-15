export const LEXER_CODES = {
  unexpectedCharacter: "GPC1000",
  roundedNumber: "GPC1002",
  unterminatedComment: "GPC1100",
  unterminatedString: "GPC1102",
  newlineInString: "GPC1103",
  invalidHexadecimalEscape: "GPC1104",
  unknownEscape: "GPC1105",
  incompleteEscape: "GPC1106",
  hexadecimalLiteralRange: "GPC1111",
  binaryLiteralRange: "GPC1112",
  decimalLiteralRange: "GPC1113",
  fractionalLiteralRange: "GPC1114",
} as const;
