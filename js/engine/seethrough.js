// See-through foliage: anything standing between the camera and the hero is stippled away
// in a soft circle, so a tree or a building never hides the fight. Works with instanced meshes.
export const SEE = { uSee: { value: null }, uCam: { value: null }, uSeeR: { value: 2.3 }, uSeeOn: { value: 0 } };

function patch(sh) {
  sh.uniforms.uSee = SEE.uSee;
  sh.uniforms.uCam = SEE.uCam;
  sh.uniforms.uSeeR = SEE.uSeeR;
  sh.uniforms.uSeeOn = SEE.uSeeOn;
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vSeeW;')
    .replace('#include <project_vertex>', `#include <project_vertex>
  vec4 seeW = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    seeW = instanceMatrix * seeW;
  #endif
  vSeeW = (modelMatrix * seeW).xyz;`);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vSeeW;\nuniform vec3 uSee;\nuniform vec3 uCam;\nuniform float uSeeR;\nuniform float uSeeOn;')
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  if (uSeeOn > 0.5) {
    vec3 cd = uSee - uCam;
    float tt = dot(vSeeW - uCam, cd) / dot(cd, cd);
    if (tt > 0.25 && tt < 0.985) {
      float dd = length(vSeeW - (uCam + cd * tt));
      float k = 1.0 - smoothstep(uSeeR * 0.55, uSeeR, dd);
      vec2 q = floor(gl_FragCoord.xy * 0.5);
      float n = fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453);
      if (k * 0.82 > n) discard;
    }
  }`);
}

export function seeThrough(mat) {
  if (mat && !mat.userData.see) { mat.userData.see = true; mat.onBeforeCompile = patch; }
  return mat;
}
