// Draws the cup: rim, crema, foam, and the tan lines inside the leaves.
uniform float uSurfaceSize;
uniform float uLineShade;
uniform float uLineMargin;
uniform float uLineCut;
uniform float uLineSoftness;

const vec3 OUTSIDE = vec3(0.09, 0.05, 0.03);
const vec3 RIM_LIGHT = vec3(0.93, 0.90, 0.86);
const vec3 RIM_DARK = vec3(0.60, 0.54, 0.48);
const vec3 CREMA_DARK = vec3(0.42, 0.22, 0.09);
const vec3 CREMA_LIGHT = vec3(0.74, 0.48, 0.23);
const vec3 FOAM_EDGE = vec3(0.86, 0.66, 0.42);
const vec3 FOAM = vec3(0.98, 0.95, 0.90);
const vec3 LEAF_LINE = vec3(0.80, 0.58, 0.34);

void main() {
  vec2 p = toCup(vUv);
  float r = length(p);
  if (r > 1.045) {
    outColor = vec4(OUTSIDE, 1.0);
    return;
  }
  if (r > 1.0) {
    float t = (r - 1.0) / 0.045;
    float shadow = abs(t - 0.4) * (1.0 + 0.5 * dot(p, vec2(0.4, -0.6)));
    outColor = vec4(mix(RIM_LIGHT, RIM_DARK, shadow), 1.0);
    return;
  }

  vec4 s = texture(uSurface, vUv);
  vec2 t = vec2(1.5 / uSurfaceSize, 0.0);
  float dx = texture(uSurface, vUv + t.xy).r - texture(uSurface, vUv - t.xy).r;
  float dy = texture(uSurface, vUv + t.yx).r - texture(uSurface, vUv - t.yx).r;

  vec3 crema = mix(CREMA_DARK, CREMA_LIGHT, clamp(s.g, 0.0, 1.2));
  crema *= 0.95 + 0.1 * noise(p * 140.0);
  vec3 color = mix(crema, FOAM_EDGE, smoothstep(0.12, 0.5, s.r));

  // Leaf lines show only well inside the foam, so a white edge always survives.
  // The margin is a distance across the cup, so it ignores the picture's size.
  float inside = 1.0;
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 0.5236;
    vec2 w = vec2(cos(a), sin(a));
    inside = min(inside, min(
      texture(uSurface, vUv + w * uLineMargin / 1024.0).r,
      texture(uSurface, vUv + w * uLineMargin * 0.5 / 1024.0).r
    ));
  }
  float line = smoothstep(uLineCut, uLineCut + uLineSoftness, s.b) *
    smoothstep(0.35, 0.9, inside);
  vec3 foam = mix(FOAM, LEAF_LINE, clamp(line * uLineShade, 0.0, 0.85));
  color = mix(color, foam, smoothstep(0.4, 0.75, s.r));

  // A little light from above, and shadow under the rim.
  color *= 1.0 + 0.10 * (-dx * 0.5 + dy);
  color *= mix(0.62, 1.0, smoothstep(1.0, 0.93, r));
  outColor = vec4(color, 1.0);
}
