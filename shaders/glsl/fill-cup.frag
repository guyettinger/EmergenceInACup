// An untouched cup: marbled crema and no milk.
void main() {
  vec2 p = toCup(vUv);
  float w = noise(p * 3.0) * 2.0;
  float crema =
    0.5 * noise(vec2(length(p) * 9.0 + w, atan(p.y, p.x) * 1.5 + w)) +
    0.5 * noise(p * 7.0 + w);
  outColor = vec4(0.0, crema, 0.0, 1.0);
}
