// Moves the milk and crema, then adds the new milk under the stream.
uniform float uSurfaceSize;
uniform float uLineAmount;
uniform vec2 uLineSide;
uniform float uLineWidth;
uniform float uLighten;

// Pulls blurred edges back to a clean line, so leaves stay crisp.
const float SHARPEN = 3.0;

// A smooth lookup that blurs far less than the built-in one.
vec4 sharpLookup(vec2 uv) {
  vec2 N = vec2(uSurfaceSize), x = uv * N, c = floor(x - 0.5) + 0.5, f = x - c;
  vec2 a = f * (-0.5 + f * (1.0 - 0.5 * f));
  vec2 b = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 d = f * (0.5 + f * (2.0 - 1.5 * f));
  vec2 e = f * f * (-0.5 + 0.5 * f);
  vec2 w = b + d, m = (c + d / w) / N, l = (c - 1.0) / N, r = (c + 2.0) / N;
  vec4 s =
    texture(uSurface, vec2(m.x, l.y)) * w.x * a.y +
    texture(uSurface, vec2(l.x, m.y)) * a.x * w.y +
    texture(uSurface, m) * w.x * w.y +
    texture(uSurface, vec2(r.x, m.y)) * e.x * w.y +
    texture(uSurface, vec2(m.x, r.y)) * w.x * e.y;
  s /= w.x * a.y + a.x * w.y + w.x * w.y + e.x * w.y + w.x * e.y;

  // Stay within the nearby values, so no edge overshoots.
  vec2 q = 0.5 / N;
  vec4 A = texture(uSurface, uv + q), B = texture(uSurface, uv - q);
  vec4 C = texture(uSurface, uv + vec2(q.x, -q.y));
  vec4 D = texture(uSurface, uv + vec2(-q.x, q.y));
  return clamp(s, min(min(A, B), min(C, D)), max(max(A, B), max(C, D)));
}

void main() {
  vec2 p = toCup(vUv);
  if (length(p) > 1.0) {
    outColor = vec4(0.0);
    return;
  }
  vec2 middle = keepInside(p - 0.5 * uDt * velocityAt(p));
  vec2 q = keepInside(p - uDt * velocityAt(middle));
  vec4 s = sharpLookup(toUv(q));
  s.r = clamp(
    s.r + SHARPEN * uDt * s.r * (1.0 - s.r) * (s.r - 0.5), 0.0, 1.0);

  vec2 d = p - uStreamAt;
  float r2 = uSourceRadius * uSourceRadius;
  float rate = uMilkRate / (3.14159 * uSourceRadius * uSourceRadius) *
    exp(-dot(d, d) / r2);
  float added = 1.0 - exp(-rate * uDt);
  float across = dot(d, uLineSide) / uLineWidth;
  s.r = mix(s.r, 1.0, added);
  s.b = mix(s.b, uLineAmount * exp(-across * across), added);
  s.b = clamp(
    s.b + SHARPEN * uDt * 2.0 * s.b * (1.0 - s.b) * (s.b - 0.45), 0.0, 1.0);

  // Before foam rises, milk sinks and only lightens the crema.
  float lighten = uLighten * uDt * exp(-dot(d, d) / 0.012);
  s.g = mix(s.g, 1.15, min(lighten, 1.0));
  outColor = s;
}
