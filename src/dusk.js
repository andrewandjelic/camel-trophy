/* Twilight, in the evening and before the sun comes up: over the place where the sun is it burns yellow and orange, above that rose and violet, overhead it is deep blue, and on the other side of the sky a band of rose stands over the blue-grey shadow of the earth. The clouds are dark shreds before it then, glowing at their edges and for some minutes from below. Whatever faces the glow is warm, whatever turns away from it is blue.
 * The colours are by eye, after photographs and after the painted dawn behind Carl Akeley's striped hyenas (ASSUMED). Used by clouds.js and ground.js; hours.js gives the light. */
import * as THREE from 'three';
/** x: how much of the sky it has taken, 0 to 1. y: how high the sun stands, degrees. z: how far the clouds have gone to pieces, 0 to 1. */
export const TWI = { uTwi: { value: new THREE.Vector3() } };
export const TWILIGHT = `
  uniform vec3 uTwi;
  float dh(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float dn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(dh(i),dh(i+vec2(1,0)),f.x),mix(dh(i+vec2(0,1)),dh(i+vec2(1,1)),f.x),f.y); }
  /** What heaps of cloud leave behind when they go to pieces: 0 to 1, half of it above .5. */
  float rags(vec2 p){ p += .45*vec2(dn(p*1.3+3.), dn(p*1.3+9.)); return dn(p)*.46+dn(p*2.17+7.)*.27+dn(p*4.6+3.)*.16+dn(p*9.7+11.)*.11; }
  /** The sky in direction d. to: where the sun is, level. */
  vec3 twilight(vec3 d, vec3 to){ float sink = smoothstep(.5, -9., uTwi.y), h = degrees(asin(clamp(d.y, 0., 1.)))/mix(1.12, .66, sink), side = max(.5+.5*dot(normalize(d.xz+1e-5), to.xz), 0.), near = pow(side, 2.2);
    vec3 a = mix(vec3(1.85,.74,.105), vec3(1.42,.38,.095), smoothstep(0., 7., h)); a = mix(a, vec3(.70,.255,.175), smoothstep(5., 16., h)); a = mix(a, vec3(.235,.170,.190), smoothstep(14., 29., h)); a = mix(a, vec3(.092,.088,.165), smoothstep(26., 48., h));
    vec3 b = mix(vec3(.105,.112,.165), vec3(.215,.150,.175), smoothstep(2., 10., h)); b = mix(b, vec3(.105,.098,.170), smoothstep(11., 27., h)); b = mix(b, vec3(.070,.074,.152), smoothstep(24., 46., h));
    return mix(mix(b, a, near), vec3(.034,.043,.112), smoothstep(40., 84., h))*mix(1.05, .10, sink); }
  /** A cloud before it. a: how thick it is there, up: how much light gets there at all, 0 to 1, ny: how much its surface looks up, rag: 0 to 1, no two places alike. */
  vec3 shreds(vec3 d, vec3 to, float a, float up, float ny, float rag){ float sink = smoothstep(.5, -9., uTwi.y), side = pow(max(.5+.5*dot(normalize(d.xz+1e-5), to.xz), 0.), 3.), under = smoothstep(2.5, -.5, uTwi.y)*smoothstep(-5.5, -2., uTwi.y), low = smoothstep(.15, -.65, ny)*(.40+.80*rag);
    return vec3(.041,.041,.069)*mix(1.3, .16, sink)*(.80+.45*up)*(.78+.35*rag) + vec3(1.,.36,.13)*(side*(1.-a)*(1.-a)*.62*mix(1., .14, sink) + under*low*(.06+.30*side)) + vec3(.11,.05,.075)*under*low*(1.-side); }`;
