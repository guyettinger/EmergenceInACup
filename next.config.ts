import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Import GLSL shader files (.vert/.frag) and Markdown research docs (.md) as
  // raw strings so the PourMyFriends shader sources (see shaders/glsl/*) and the
  // validated research doc (content/research/latte-emergence.md) can live as
  // real, separate files yet be rendered in-app.
  turbopack: {
    rules: {
      "*.vert": { loaders: ["raw-loader"], as: "*.js" },
      "*.frag": { loaders: ["raw-loader"], as: "*.js" },
      "*.md": { loaders: ["raw-loader"], as: "*.js" },
    },
  },
  // Fallback for the (non-default) webpack build path.
  webpack(config) {
    config.module.rules.push({
      test: /\.(vert|frag|glsl|md)$/,
      type: "asset/source",
    });
    return config;
  },
};

export default nextConfig;
