import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Import GLSL shader files (.vert/.frag) as raw strings so the PourMyFriends
  // shader sources can live as real, separate files (see shaders/glsl/*).
  turbopack: {
    rules: {
      "*.vert": { loaders: ["raw-loader"], as: "*.js" },
      "*.frag": { loaders: ["raw-loader"], as: "*.js" },
    },
  },
  // Fallback for the (non-default) webpack build path.
  webpack(config) {
    config.module.rules.push({
      test: /\.(vert|frag|glsl)$/,
      type: "asset/source",
    });
    return config;
  },
};

export default nextConfig;
