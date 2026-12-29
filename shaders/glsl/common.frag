#version 300 es
// Shared by every pass. The engine puts this in front of each shader.
//
// Cup space: the rim is a circle of radius 1 around (0, 0), with y up. Pictures
// cover a little more than that, out to HALF on every side.
precision highp float;

in vec2 vUv;
out vec4 outColor;

const float HALF = 1.06;
const float TWO_PI = 6.2831853;
const vec2 FLOW_TEXEL = vec2(1.0 / 128.0, 0.0);

uniform sampler2D uFlow;      // rg = velocity
uniform sampler2D uSurface;   // r = milk, g = crema, b = leaf line
uniform vec2 uStreamAt;       // where the stream meets the surface
uniform vec2 uWakeFrom;       // where the wake of the pull begins
uniform float uMilkRate;      // milk added per second
uniform float uSourceRadius;
uniform float uReach;         // how far from the stream motion carries
uniform float uDt;

vec2 toCup(vec2 uv) {
  return (uv * 2.0 - 1.0) * HALF;
}

vec2 toUv(vec2 p) {
  return p / HALF * 0.5 + 0.5;
}

// The exact flow made by adding liquid at the stream inside a round cup:
// outward everywhere, and never through the rim.
vec2 milkFlow(vec2 p) {
  vec2 d = p - uStreamAt;
  float r2 = dot(d, d) + 1e-7;
  vec2 u = d / r2 * (1.0 - exp(-r2 / (uSourceRadius * uSourceRadius)));
  float a2 = dot(uStreamAt, uStreamAt);
  if (a2 > 1e-6) {
    vec2 e = p - uStreamAt / a2;
    u += e / max(dot(e, e), 1e-4);
  }
  return uMilkRate / TWO_PI * (u - p);
}

// Distance to the stream. During the pull, "the stream" is its whole wake.
float wakeDistance(vec2 p) {
  vec2 e = uWakeFrom - uStreamAt;
  vec2 q = p - uStreamAt;
  return length(q - e * clamp(dot(q, e) / max(dot(e, e), 1e-6), 0.0, 1.0));
}

// Foam resists being moved, so motion fades with distance from the stream.
vec2 velocityAt(vec2 p) {
  float d = wakeDistance(p) / uReach;
  return (texture(uFlow, toUv(p)).xy + milkFlow(p)) * (1.0 + d) * exp(-d);
}

vec2 keepInside(vec2 p) {
  float r = length(p);
  return r > 0.995 ? p * 0.995 / r : p;
}
