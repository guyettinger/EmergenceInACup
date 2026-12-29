// One round of solving for the pressure that evens the current out.
uniform sampler2D uPressure;
uniform sampler2D uDivergence;

float pressureAt(vec2 uv, float center) {
  return length(toCup(uv)) > 1.0 ? center : texture(uPressure, uv).x;
}

void main() {
  if (length(toCup(vUv)) > 1.0) {
    outColor = vec4(0.0);
    return;
  }
  vec2 t = FLOW_TEXEL;
  float c = texture(uPressure, vUv).x;
  outColor = vec4(0.25 * (
    pressureAt(vUv + t.xy, c) + pressureAt(vUv - t.xy, c) +
    pressureAt(vUv + t.yx, c) + pressureAt(vUv - t.yx, c) -
    texture(uDivergence, vUv).x
  ));
}
