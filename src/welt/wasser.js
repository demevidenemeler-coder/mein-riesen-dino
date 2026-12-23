import * as THREE from 'three';
import { SEE, GR } from './gelaende.js';
import { rauschen } from '../dino/haut.js';
import { wind } from './pflanzen.js';
export function seeBauen(hoehenBild, himmel) {
  const g = new THREE.CircleGeometry(SEE.r * 1.5, 48); g.rotateX(-Math.PI / 2);
  const u = { t: wind.uZeit, tH: { value: hoehenBild }, uR: { value: rauschen() }, dino: wind.uDino, o: himmel.u.o, m: himmel.u.m, sf: himmel.u.sf, hell: { value: 1 }, ringe: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)) }, sd: himmel.u.sonne, nebel: { value: himmel.szene.fog.color } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.0); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform float t,hell; uniform sampler2D tH,uR; uniform vec3 o,m,sf,sd,nebel; uniform vec4 dino; uniform vec4 ringe[8];
      void main(){ vec2 uvw=w.xz/${GR.toFixed(1)}+0.5; float h=texture2D(tH,uvw*${(192 / 193).toFixed(6)}+${(0.5 / 193).toFixed(6)}).r; float tief=w.y-h; if(tief<-0.02) discard;
        vec2 a=texture2D(uR,w.xz*0.055+t*vec2(0.012,0.009)).rg, b=texture2D(uR,w.xz*0.14-t*vec2(0.02,0.013)).gb; vec2 n2=(a+b-1.0);
        float ring=0.0; for(int i=0;i<8;i++){ vec4 q=ringe[i]; float al=t-q.z; if(al<0.0||al>3.2) continue; float d=length(w.xz-q.xy)-al*3.4*q.w-0.8*q.w; float s=exp(-d*d*(2.2/(q.w*q.w)))*(1.0-al/3.2); ring+=s; n2+=normalize(w.xz-q.xy+0.001)*s*0.5*sign(d); }
        vec3 n=normalize(vec3(n2.x*0.9,1.0,n2.y*0.9)); vec3 v=normalize(cameraPosition-w); float fr=pow(1.0-max(dot(n,v),0.0),3.0);
        vec3 flach=vec3(0.36,0.80,0.76), tiefe=vec3(0.05,0.33,0.52); vec3 c=mix(flach,tiefe,smoothstep(0.05,2.2,tief))*hell; vec3 sp=mix(m,o,0.45); c=mix(c,sp,0.18+0.55*fr);
        float gl=pow(max(dot(reflect(-v,n),sd),0.0),90.0); c+=sf*gl*0.8; float fu=texture2D(uR,w.xz*0.35+t*0.03).r; c+=0.10*smoothstep(0.62,0.72,fu)*hell;
        float schaum=smoothstep(0.42+0.16*sin(t*0.8+fu*6.0),0.05,tief+fu*0.28-0.1); schaum=max(schaum,smoothstep(0.35,0.8,ring*(0.65+fu*0.7))); c=mix(c,vec3(1.0)*hell,schaum*0.75);
        float ab=length(cameraPosition-w); c=mix(c,nebel,smoothstep(60.0,330.0,ab)*0.9);
        gl_FragColor=vec4(c, clamp(smoothstep(-0.02,0.25,tief)*0.72+smoothstep(0.3,2.0,tief)*0.22+schaum*0.3,0.0,0.96));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  m.position.set(SEE.x, SEE.y, SEE.z); m.renderOrder = 2; let k = 0;
  return { m, u, ring(x, z, s) { u.ringe.value[k].set(x, z, wind.uZeit.value, s); k = (k + 1) % 8; } };
}
