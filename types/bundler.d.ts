declare module "*?raw" {
  const text: string;
  export default text;
}

declare module "*?url" {
  const url: string;
  export default url;
}

declare module "*.css";

interface ImportMeta {
  glob<Module>(
    pattern: string,
    options?: { query?: string; import?: string; eager?: boolean },
  ): Record<string, Module>;
}
