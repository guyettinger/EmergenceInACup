// Allow importing GLSL shader sources as raw strings (see next.config.ts).
declare module "*.vert" {
  const source: string;
  export default source;
}

declare module "*.frag" {
  const source: string;
  export default source;
}

declare module "*.glsl" {
  const source: string;
  export default source;
}

// Allow importing Markdown docs as raw strings (see next.config.ts) so the
// validated research doc can be rendered by the in-app markdown viewer.
declare module "*.md" {
  const source: string;
  export default source;
}
