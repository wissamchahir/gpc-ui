export const buildTextConstant = (textName: string, lengthName: string, text: string) => [
  `const string ${textName} = ${JSON.stringify(text)};`,
  `define ${lengthName} = ${text.length};`,
];
