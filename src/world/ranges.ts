// The far country's paint: the ranges round the valley as the backdrop ring draws them (src/world/terrain.ts).
// Moved here from src/gfx/hand.ts for the zone remaster's far-range pass (docs/REMASTER-ZONE.md, item 6).

/** The far country: a slope one colour a plane, firs a dark belt, the snow in two values, no texture. */
export function handBackFrag(common: string, light: string): string {
  return /* glsl */ `
#define HAND_LAND 1
${common}
${light}
varying vec3 vWorld;
varying vec3 vNormal;
varying float vForest;
varying float vGully;
void main() {
  vec3 N = normalize(vNormal);
  hDist = length(vWorld - uCamPos);
  hW = hDist / 150.0;
  hHaze = vWorld;
  vec3 c = vWorld;
  float rnd = 0.5;
  vec2 xz = c.xz;
  float y = c.y;
  float j = rnd - 0.5;
  float nBig = hN(xz, 0.0009).r;
  float nMid = hN(xz, 0.0047).g;
  // (a range is folded: the ground in a gully takes its dark value and a spur its light one, whatever the hour,
  // so the folds that run down from a saddle can be told apart when the sun is on both their sides)
  float fold = (vGully - 0.42) * 0.9;
  vec3 grass = mix(hex(74., 138., 46.), hex(128., 176., 58.), mix(0.25, 0.75, HQ(0.5, nBig * 0.4 + nMid * 0.3 + 0.15 - fold + j * 0.1)));
  grass = mix(grass, hex(150., 164., 84.), HQ(280., y + (nMid - 0.5) * 80.));
  float ripe = hNu(xz * 0.0013 + 0.37, 0.0013).b;
  grass = mix(grass, hex(186., 182., 100.), HQ(0.62, ripe + (nBig - 0.5) * 0.3 + j * 0.1) * 0.42 * (1.0 - step(205., y)));
  // a fir stand is a band with a toothed top, never a count of trees
  float rag = hNu(xz * 0.0127 + 0.2, 0.0127).r;
  float forest = HQ(0.36, vForest + (rag - 0.5) * 0.4 + j * 0.2);
  vec3 col = mix(grass, hex(30., 64., 50.), forest);
  float rockW = max(HQ(0.0, 0.59 - N.y + (nMid - 0.5) * 0.16), HQ(0.0, y - 330. - (nBig - 0.5) * 120.));
  float tone = HQ(0.5, hN(xz + y * 1.3, 0.003).r * 0.5 + 0.25 - fold);
  col = mix(col, mix(hex(104., 98., 128.), hex(162., 150., 150.), 0.25 + tone * 0.5), rockW);
  // the snow lies lower in a gully than on the spur beside it: tongues of it run down the range's flanks
  float snowLine = 372. + (nBig - 0.5) * 110. - vGully * 170.;
  float snowW = HQ(0.0, y - snowLine + j * 30.) * HQ(0.4 - vGully * 0.14, N.y);
  snowW = max(snowW, HQ(0.0, y - snowLine - 110.) * HQ(0.18, N.y));
  // (and it is folded like the ground under it: the snow in a gully's bed is its shade value, so a summit's face
  // is shoulders with a recess between them and not one blank plane)
  col = mix(col, mix(hex(186., 200., 232.), hex(246., 249., 255.), HQ(0.5, 1.02 - vGully + (nMid - 0.5) * 0.14)), snowW);
  Paint s;
  s.albedo = col;
  s.N = N;
  s.shadow = hSoft(cloudShadow(vWorld));
  s.ao = 1.0 - forest * 0.3;
  s.wrap = mix(mix(0.5, 0.1, rockW), 0.3, snowW);
  s.sheen = 0.0;
  s.gloss = 0.0;
  gl_FragColor = vec4(applyHaze(paintLight(s, vWorld), hHaze), 1.0);
}`;
}
