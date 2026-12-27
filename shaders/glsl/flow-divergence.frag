// Measures where the current would pile liquid up or leave a gap.
vec2 flowAt(vec2 uv, vec2 center) {
  return length(toCup(uv)) > 1.0 ? -center : texture(uFlow, uv).xy;
}

void main() {
  if (length(toCup(vUv)) > 1.0) {
    outColor = vec4(0.0);
    return;
  }
  vec2 t = FLOW_TEXEL;
  vec2 c = texture(uFlow, vUv).xy;
  outColor = vec4(0.5 * (
    flowAt(vUv + t.xy, c).x - flowAt(vUv - t.xy, c).x +
    flowAt(vUv + t.yx, c).y - flowAt(vUv - t.yx, c).y
  ));
}
