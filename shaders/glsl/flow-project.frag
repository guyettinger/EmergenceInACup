// Applies the pressure, so liquid is neither created nor lost by the current.
uniform sampler2D uPressure;

float pressureAt(vec2 uv, float center) {
  return length(toCup(uv)) > 1.0 ? center : texture(uPressure, uv).x;
}

void main() {
  vec2 p = toCup(vUv);
  if (length(p) > 1.0) {
    outColor = vec4(0.0);
    return;
  }
  vec2 t = FLOW_TEXEL;
  float c = texture(uPressure, vUv).x;
  vec2 u = texture(uFlow, vUv).xy - 0.5 * vec2(
    pressureAt(vUv + t.xy, c) - pressureAt(vUv - t.xy, c),
    pressureAt(vUv + t.yx, c) - pressureAt(vUv - t.yx, c)
  );
  outColor = vec4(u * smoothstep(1.0, 0.93, length(p)), 0.0, 1.0);
}
