// Carries the current along, slows it down, and adds the stream's push.
uniform float uDrag;
uniform vec2 uForce;
uniform float uForceRadius;
uniform float uWakePull;

void main() {
  vec2 p = toCup(vUv);
  if (length(p) > 1.0) {
    outColor = vec4(0.0);
    return;
  }
  vec2 q = keepInside(p - uDt * velocityAt(p));
  vec2 t = FLOW_TEXEL;
  vec2 u = texture(uFlow, toUv(q)).xy;
  vec2 neighbors = 0.25 * (
    texture(uFlow, vUv + t.xy).xy + texture(uFlow, vUv - t.xy).xy +
    texture(uFlow, vUv + t.yx).xy + texture(uFlow, vUv - t.yx).xy
  );
  u += 0.35 * (neighbors - texture(uFlow, vUv).xy);
  u *= exp(-uDrag * uDt);

  vec2 d = p - uStreamAt;
  u += uForce * uDt * exp(-dot(d, d) / (uForceRadius * uForceRadius));
  float k = wakeDistance(p) / uForceRadius;
  u.y -= uWakePull * uDt * exp(-k * k);
  outColor = vec4(u, 0.0, 1.0);
}
