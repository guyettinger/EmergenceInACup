import baseVertexShader from "./base.vert";
import displayShader from "./display.frag";
import splatShader from "./splat.frag";
import curlShader from "./curl.frag";
import vorticityShader from "./vorticity.frag";
import divergenceShader from "./divergence.frag";
import scaleShader from "./scale.frag";
import pressureShader from "./pressure.frag";
import gradientShader from "./gradient.frag";
import macCormackShader from "./macCormack.frag";
import advectionShader from "./advection.frag";

export {
  baseVertexShader,
  displayShader,
  splatShader,
  curlShader,
  vorticityShader,
  divergenceShader,
  scaleShader,
  pressureShader,
  gradientShader,
  macCormackShader,
  advectionShader,
};

export { default as fullscreenShader } from "./fullscreen.vert";
export { default as commonShader } from "./common.frag";
export { default as noiseShader } from "./noise.frag";
export { default as fillCupShader } from "./fill-cup.frag";
export { default as streamForceShader } from "./stream-force.frag";
export { default as flowDivergenceShader } from "./flow-divergence.frag";
export { default as flowPressureShader } from "./flow-pressure.frag";
export { default as flowProjectShader } from "./flow-project.frag";
export { default as surfaceMoveShader } from "./surface-move.frag";
export { default as drawCupShader } from "./draw-cup.frag";
