import { ShaderChunk } from 'three';
// Sanftere Farben für das ganze Spiel: Kräftige Töne werden deutlich zurückgenommen, sanfte kaum.
// Alle Oberflächen, Himmel und Funken laufen durch diese beiden Bausteine; der Nebel bekommt dasselbe, damit der Horizont ohne Kante bleibt.
const WENIG = 0.95, VIEL = 0.64, GRUEN = 0.27; // Anteil, der von der Farbe bleibt; großes Wiesengrün leuchtet am stärksten und wird extra gedämpft
const milde = (z, q) => `{ vec3 mc = max(${q}, vec3(0.0)); float mh = max(mc.r, max(mc.g, mc.b)), ms = mh > 0.0001 ? (mh - min(mc.r, min(mc.g, mc.b))) / mh : 0.0; ${z} = mix(vec3(dot(mc, vec3(0.3, 0.55, 0.15))), mc, mix(${WENIG.toFixed(3)}, ${VIEL.toFixed(3)}, ms) - ${GRUEN.toFixed(3)} * max(0.0, mc.g - max(mc.r, mc.b)) / max(mh, 0.0001)); }`;
ShaderChunk.colorspace_fragment += `\n${milde('gl_FragColor.rgb', 'gl_FragColor.rgb')}\n`;
ShaderChunk.fog_fragment = ShaderChunk.fog_fragment.replace('#ifdef USE_FOG', `#ifdef USE_FOG\n\tvec3 nebelF;\n\t${milde('nebelF', 'fogColor')}`).replace('gl_FragColor.rgb, fogColor,', 'gl_FragColor.rgb, nebelF,');
if (!ShaderChunk.fog_fragment.includes('gl_FragColor.rgb, nebelF,')) console.error('Nebelbaustein hat sich geändert');
