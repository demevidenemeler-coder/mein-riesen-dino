import * as THREE from 'three';
/** Großes, feuchtes Auge: Iris, Pupille und Glanzlichter entstehen im Shader. */
export function augenMaterial(irisFarbe = '#7a4a1e') {
  return new THREE.ShaderMaterial({
    uniforms: { uBlick: { value: new THREE.Vector3(0, 0, 1) }, uIris: { value: new THREE.Color(irisFarbe) }, uPupille: { value: 0.58 }, uHell: { value: 1 }, uFunkel: { value: 0 }, uIrisR: { value: 0.98 } },
    vertexShader: `varying vec3 vD; varying vec3 vN; varying vec3 vV;
      void main(){ vD = normalize(position); vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uBlick,uIris; uniform float uPupille,uHell,uFunkel,uIrisR; varying vec3 vD,vN,vV;
      void main(){
        vec3 d = normalize(vD), n = normalize(vN);
        float a = acos(clamp(dot(d, normalize(uBlick)),-1.0,1.0));
        float w = fwidth(a)*1.2;
        vec3 weiss = mix(vec3(0.80,0.83,0.88), vec3(1.0,0.995,0.98), smoothstep(-0.7,0.5,n.y*0.6+dot(n,vV)));
        float ir = a/uIrisR;
        vec3 q = d - uBlick*dot(d,uBlick); float win = atan(q.y, q.x);
        vec3 iris = mix(uIris*2.0, uIris*0.62, smoothstep(0.0,1.0, ir*0.7 + 0.35*q.y/ max(uIrisR,0.1)));
        iris *= 0.92+0.08*sin(win*22.0)*smoothstep(0.35,0.8,ir);
        iris *= 1.0-0.6*smoothstep(0.80,1.0,ir);
        vec3 c = mix(iris, weiss, smoothstep(uIrisR-w,uIrisR+w,a));
        c = mix(vec3(0.035,0.02,0.03), c, smoothstep(uPupille-w-0.02,uPupille+w+0.02,a));
        c *= 0.55+0.45*smoothstep(-0.05,0.75,dot(n,vV)+0.2);
        vec3 l1 = normalize(vec3(-0.34,0.50,0.80)), l2 = normalize(vec3(0.30,-0.32,0.90));
        float g1 = smoothstep(0.965,0.978,dot(n,l1)), g2 = smoothstep(0.988,0.994,dot(n,l2));
        float g3 = smoothstep(0.992,0.996,dot(n,normalize(vec3(0.02,0.36,0.93))))*uFunkel;
        c = c*uHell + vec3(1.0)*(g1+0.55*g2+g3)*mix(0.55,1.0,uHell);
        gl_FragColor = vec4(c,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
