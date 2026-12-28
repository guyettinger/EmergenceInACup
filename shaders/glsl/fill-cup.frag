// Streaks that follow the rim, at one distance and angle from the center.
float streaks(float radius, float angle, float warp) {
  return noise(vec2(radius * 9.0 + warp, angle * 1.5 + warp));
}

// An untouched cup: marbled crema and no milk.
void main() {
  vec2 p = toCup(vUv);
  float w = noise(p * 3.0) * 2.0;
  float r = length(p);
  float angle = atan(p.y, p.x);

  // The angle jumps by a full turn at the far left. Fade each side into the
  // other there, or the streaks end in a visible line.
  float otherSide = angle - sign(angle) * TWO_PI;
  float blend = 0.5 * smoothstep(0.5 * TWO_PI - 0.8, 0.5 * TWO_PI, abs(angle));
  float ring = mix(streaks(r, angle, w), streaks(r, otherSide, w), blend);

  outColor = vec4(0.0, 0.5 * ring + 0.5 * noise(p * 7.0 + w), 0.0, 1.0);
}
