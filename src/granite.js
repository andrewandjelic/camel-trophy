/* Granite as a few hundred thousand years of sun and rain leave it: one map of the whole hill behind the river, 6 cm a texel, painted once by the graphics card. Nothing on it repeats, because nothing is laid twice.
 * It knows the shape of the hill (the same sums as granite() in savannah.js) and changes none of it: only where the sheets of stone end that have come off like the skins of an onion, where the water runs down, what is old and overgrown and what has just come to light.
 * Red: how far it is to the nearest edge of a sheet, above it (more than a half) or below. Green: how thick that sheet is. Blue: dark where water runs. Alpha: how old the skin is. ROCK is what plain.js makes of that; STONE, the stone itself and its lichen, belongs to the boulders as well (rocks.js). */
import * as THREE from 'three'; import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'; import { DOMES } from './savannah.js';
export const HILL = [334, 4, 130, 72], REACH = 0.5;      // where the map lies: s, d, how long, how wide; and how far from an edge red still counts, m
const V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', LAND = `
  varying vec2 vUv; uniform vec4 uA[8], uB[8];
  float h1(ivec2 i){ uint n = uint(i.x)*374761393u + uint(i.y)*668265263u; n = (n^(n>>13))*1274126177u; return float(n^(n>>16))/4294967296.; }      // the same numbers as in noise.js, to the last bit: the edges have to lie where the ground has its steps
  float n1(vec2 p){ ivec2 i = ivec2(floor(p)); vec2 f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+ivec2(1,0)),f.x),mix(h1(i+ivec2(0,1)),h1(i+ivec2(1,1)),f.x),f.y); }
  float jn(vec2 p){ return n1(p)*2.-1.; }
  float fb(vec2 p){ p += .35*vec2(n1(p*1.9+31.),n1(p*1.9+57.)); return n1(p)*.45+n1(mat2(.80,.60,-.60,.80)*p*2.3+9.)*.30+n1(mat2(.28,.96,-.96,.28)*p*5.1+17.)*.25; }      // every octave turned against the last, or one sees the squares it is made of
  float dome(vec4 a, vec4 b, vec2 p){ vec2 q = p-a.xy; float c = cos(b.y), n = sin(b.y); q = vec2(q.x*c+q.y*n, q.y*c-q.x*n)/a.zw; float r = dot(q,q); return r >= 1.3 ? -1. : b.x*(1.-pow(r, b.z)); }
  float hill(vec2 p){ float y = -9.; for (int i = 0; i < 8; i++) { float e = dome(uA[i], uB[i], p), k = max(0., 1.5-abs(y-e))/1.5; y = max(y, e)+.375*k*k; } return y; }
  float skins(vec2 p, float y){ return (y+1.5*jn(p/10.5+vec2(0.,5.)))/.9; }
  vec2 at(){ return vec2(${HILL[0]}.,${HILL[1]}.)+vUv*vec2(${HILL[2]}.,${HILL[3]}.); }`;
/** First the lie of the land, coarse: height, the way up, and how high above the soil. */
const LIE = `${LAND}
  void main(){ vec2 p = at(), q = (p-vec2(396.,32.))/vec2(58.,50.); float y = hill(p), g = y+.33*jn(p/7.3)+.14*jn(p/2.9); gl_FragColor = vec4(y, dFdx(g)/dFdx(p.x), dFdy(g)/dFdy(p.y), g-1.5*jn(p/95.+vec2(3.,0.))-.42*jn(p/31.+vec2(0.,7.))-1.3*exp(-dot(q,q))); }`;      // the soil round the hill as land() has it
/** Then the points through which edges run: where the nearest one lies, and how thick the sheet is that ends there. */
const SEED = `${LAND}
  uniform sampler2D tG;
  /** Random numbers with straight lines between them, on triangles: its contours run straight for a bit and then turn a corner, as stone breaks. */
  float tn(vec2 p){ vec2 s = p+(p.x+p.y)*.3660254; ivec2 i = ivec2(floor(s)); vec2 f = fract(s); float u = max(f.x,f.y), v = min(f.x,f.y); return h1(i)*(1.-u)+h1(i+(f.x > f.y ? ivec2(1,0) : ivec2(0,1)))*(u-v)+h1(i+ivec2(1))*v; }
  void main(){ vec2 p = at(), e = vec2(dFdx(p.x), dFdy(p.y)); vec4 G = textureLod(tG, vUv, 0.); float y = hill(p), j = tn(p*3.3+7.);
    // every whole number is an edge: of the skins that the ground has steps for, of thinner sheets, and of flakes. Each fades in and out on its own, and a thin one gives way to a thick one
    vec3 a = vec3(skins(p,y)+.26*(tn(p*.52)-.5)+.12*(tn(p*1.5+3.)-.5)+.03*(j-.5), (y*.55+2.*tn(p/4.6+3.)+.30*tn(p/1.25)+.05*j)/1.05, (y*.45+1.*tn(p/2.4+9.)+.16*tn(p/.7+4.)+.03*j)/.46), ax = dFdx(a)/e.x, ay = dFdy(a)/e.y, q = max(ax*ax+ay*ay, .02), n = floor(a+.5), r = a-n, d = abs(r)/sqrt(q);
    float A = smoothstep(.12,.5,jn(p/12.+vec2(9.,31.)))*smoothstep(.2,1.4,y)*(.35+.65*n1(p/1.3+n.x*9.7))*mix(.06,1.,smoothstep(.40,.60,n1(p/3.6+n.x*13.7))), B = .55*smoothstep(.52,.68,n1(p/8.3+21.))*smoothstep(.36,.62,n1(p/2.9+n.y*7.3))*smoothstep(.3,1.1,y), C = .20*smoothstep(.46,.70,n1(p/4.1+33.)+.22*smoothstep(1.5,.3,G.w)*smoothstep(.12,.35,length(G.yz)))*smoothstep(.45,.75,n1(p/1.3+n.z*5.1));
    B *= 1.-smoothstep(.02,.2,A)*smoothstep(1.4,.7,d.x); C *= (1.-smoothstep(.02,.2,A)*smoothstep(1.,.5,d.x))*(1.-smoothstep(.02,.2,B)*smoothstep(1.,.5,d.y)); vec3 T = vec3(A,B,C)*step(d, vec3(.075)); float t = max(T.x,max(T.y,T.z)); vec3 w = t == T.x ? vec3(r.x, ax.x, ay.x) : t == T.y ? vec3(r.y, ax.y, ay.y) : vec3(r.z, ax.z, ay.z); gl_FragColor = vec4(w/length(w.yz), t); }`;      // red: how far above the edge, m; green and blue: which way is up from it; alpha: how thick, nothing if no edge is near
/** From them the true distance: to the nearest edge below one's feet and to the nearest above one's head. Halfway between two sheets neither counts. */
const EDGE = `${LAND}
  uniform sampler2D tS; void main(){ ivec2 c = ivec2(gl_FragCoord.xy), m = textureSize(tS,0); vec2 px = vec2(${HILL[2]}.,${HILL[3]}.)/vec2(m), up = vec2(9.,0.), lo = up;
    for (int i = -8; i < 9; i++) for (int j = -8; j < 9; j++) { vec4 s = texelFetch(tS, clamp(c+ivec2(i,j), ivec2(0), m-1), 0); if (s.w < .01) continue; vec2 v = s.x*s.yz-vec2(i,j)*px; float d = length(v); if (dot(v,s.yz) > 0.) { if (d < up.x) up = vec2(d,s.w); } else if (d < lo.x) lo = vec2(d,s.w); }
    vec2 e = up.x < lo.x ? up : vec2(-lo.x,lo.y); gl_FragColor = vec4(clamp(.5+.5*e.x/${REACH}, 0., 1.), e.y*smoothstep(${REACH}, ${(REACH * 0.6).toFixed(2)}, abs(e.x))*smoothstep(0., .25, abs(up.x-lo.x)/(up.x+lo.x)), 0., 1.); }`;
/** Then where water seeps out: wide dark growths, narrow ones, places that it washes clean, and grain. Most of it starts where the slope begins and under the edges of the sheets. */
const SEEP = `${LAND}
  uniform sampler2D tG, tE;
  void main(){ vec2 p = at(); float w = smoothstep(.06,.24,length(textureLod(tG, vUv, 0.).yz)), many = smoothstep(.35,.65,n1(p/13.+17.)); vec2 e = textureLod(tE, vUv, 0.).xy; float under = smoothstep(.05,.4,e.y)*smoothstep(.1,.4,e.x)*step(e.x,.54);
    gl_FragColor = vec4(w*(smoothstep(.79-.16*many,.90,n1(p*1.05+3.))*(.4+.6*n1(p/2.3+8.))+.8*under*smoothstep(.45,.65,n1(p*1.4+90.))), w*(smoothstep(.80-.12*many,.92,n1(p*2.9+11.))+.7*under*smoothstep(.5,.7,n1(p*3.7+95.))), w*smoothstep(.74,.88,n1(p*1.5+71.)), n1(p*6.1)); }`;
/** And what comes of it. From every place back up the way the water came down: dark growth starts at a wet spot and gets thinner the further down one goes. */
const WEAR = `${LAND}
  uniform sampler2D tG, tE, tW;
  void main(){ vec2 p = at(), x = vUv; vec4 G = textureLod(tG, vUv, 0.), E = textureLod(tE, vUv, 0.); float steep = length(G.yz), dark = 0., thin = 0., pale = 0., lines = 0., len = 0., sd = (E.x-.5)*${(2 * REACH).toFixed(1)};
    for (int i = 0; i < 80; i++) { vec4 g = textureLod(tG, x, 0.); float s = length(g.yz); if (s < .03 || g.x < -.6) break; vec4 q = textureLod(tW, x, 0.); x += g.yz/s*.18/vec2(${HILL[2]}.,${HILL[3]}.); len += .18; dark += q.r*exp(-len/8.); thin += q.g*exp(-len/4.); pale += q.b*exp(-len/6.); lines += (q.a-.5)*exp(-len/3.5); }
    lines *= 1.7; float run = 1.-exp(-(dark*1.3+thin*.9)*.18*(1.-.7*smoothstep(.1,.5,pale*.18))); run = clamp(run*smoothstep(-1.5,1.4,lines+1.6*run-.5)*smoothstep(.04,.18,steep)*mix(.40,1.,smoothstep(.32,.62,fb(p/6.3+23.))), 0., 1.); float foot = smoothstep(.95,.10,G.w+.8*(n1(p/1.7)-.5)+.4*(n1(p/.45)-.5))*smoothstep(.10,.26,steep); run *= 1.-.8*foot;      // the foot of the hill has lain in the soil: pale and clean
    float ragged = n1(p/.9+13.)*.6+n1(p/.33+14.)*.4;
    float old = .5+2.4*(fb(p/5.6+50.)*.72+fb(p/1.1+60.)*.28-.5)+.10*lines*smoothstep(.05,.2,steep)-.35*smoothstep(.1,.6,pale*.18); old -= .9*smoothstep(.05,.4,E.y)*smoothstep(-.6,-.1,sd-1.3*(.62-ragged))*step(sd,0.)*smoothstep(.4,.6,n1(p/3.1+27.)); old = mix(old, .04+.42*ragged*ragged, .9*foot);
    gl_FragColor = vec4(E.xy, run, clamp(old, 0., 1.)); }`;
/** The stone itself, for the hill and its boulders. g: the grain, 0 mica to 1 feldspar. Light grey with a little pink and buff in it, pinker where it has just come to light, a darker skin where it is old, nearly black where water runs. Then the lichen on it: rosettes and specks, most of them grey-green, a few yellow or orange. who: their ranks, few: how many of them show, n: some noise. */
export const STONE = `
  uniform vec3 uGo; float rush(float px){ return clamp(log2(max(length(uGo)/px, 1.))*.6, 0., 2.); }      // how much softer the grain gets where it runs past by more than a pixel a picture, as on film: sharp crystals that jump from place to place are what one sees as flicker. uGo: how far the camera moves in 1/60 s (grass.js)
  vec3 stone(float g, float skin, float run){ vec3 d = mix(mix(vec3(.046,.042,.040), vec3(.215,.190,.163), smoothstep(0.,.30,g)), vec3(.430,.362,.294), smoothstep(.25,1.,g))*mix(vec3(1.,.95,.90), vec3(.56,.527,.492), smoothstep(-.10,1.,skin)); return mix(d, mix(d*vec3(.44,.40,.36), vec3(.042,.038,.034), run), smoothstep(0.,.55,run)); }
  vec3 lichen(vec3 d, float g, float who, float few, float n, float far){ float a = mix(smoothstep(.98-few, 1.03-few, who)*smoothstep(-.1,.35,g+n-.45), .45*few*few, far), hot = step(.62,who)*step(who,.65)*(1.-far); return mix(d, mix(mix(vec3(.150,.146,.112), vec3(.275,.262,.200), fract(who*37.)*.6+.4*n), vec3(.27,.155,.060), hot)*(.7+.6*g), a*.75); }`;
/** What the ground makes of it, for every pixel (a piece of the shader in plain.js, whose names it uses: vW where, N and V the way up and to the eye, c the colour, sl the slope of what is small, gA and gSun the light that gets there). */
export const ROCK = `// granite
        float rok = smoothstep(.35, .65, M.b + (m2-.5)*.25); if (rok > .01) {
          vec4 K = vec4(.5, 0., .45*smoothstep(.55,.75,m1), .2+.6*m2); vec2 w = abs(N.x) > abs(N.z) ? vW.zy : vW.xy, h = vW.xz; float up = smoothstep(.62,.80,N.y), px = length(fwidth(h)), far = smoothstep(.02, .10, px), go = rush(px); vec4 b = L(4., h*.31, go), r = L(4., mat2(.8,.6,-.6,.8)*h*.223+.3, go); if (up < .99) b = mix(L(4., w*.31, go), b, up);      // the grain twice, turned and of two sizes; from the side where it is steep. px: how much ground lies behind a pixel, m. What is finer than that has to go, or it glitters
          #ifdef TRACK
          N = normalize(mix(N, normalize(vec3(-vWide.x, 1., vWide.y)), .85*rok));      // light falls on the slope as a whole. The steps in the ground are half a metre wide and would show as soft dark bands: they get a sharp edge instead
          #endif
          vec2 s1 = b.xy*2.-1., s2 = (r.xy*2.-1.)*mat2(.8,.6,-.6,.8); float n1 = gn(h*2.7+5.), n2 = far < 1. ? mix(gn(h*7.3)*.6+gn(h*19.)*.4, .5, far) : .5, grain = mix(b.a, r.a, smoothstep(.35,.65,n1)*.6), face = 0., foot = 0., lip = 0., thick = 0.;
          #ifdef TRACK
          vec2 k = (vec2(vW.x,-vW.z)-vec2(${HILL[0]}.,${HILL[1]}.))/vec2(${HILL[2]}.,${HILL[3]}.); { vec4 q = texture(tK, k); if (vW.x < 1452.) K = q; }
          if (K.g > .015) {      // here a sheet ends. The ground is drawn where its top lies; what is below the edge lies deeper, and looking up at it one sees the broken side: how much of it depends on where one stands. A shadow falls from it as long as the sun is low, and once the slope before it lies in the shade, so does the broken side
            float T = K.g*.17*(.45+1.1*n1), x = (K.r-.5)*${(2 * REACH).toFixed(1)} + ((grain-.5)*.022 + (n2-.5)*.05)*min(1.,T*14.), f = max(fwidth(K.r)*${(2 * REACH).toFixed(1)}, .003); vec2 q = vec2(texture(tK, k+vec2(${(0.08 / HILL[2]).toFixed(7)},0.)).r, texture(tK, k+vec2(0.,${(0.08 / HILL[3]).toFixed(7)})).r)-K.r; vec3 u = vec3(q.x,0.,-q.y); u /= max(length(u), .02);
            float c0 = max(dot(V,N), .13), a = -(dot(V,u)-dot(V,N)*dot(N,u))/c0, W = min(T*max(a,0.), .42) + max(0.,T-.08)*2.5, y = -(x+min(T*a, .42)), sU = dot(uSun,u), sun = T*max(sU,0.)/max(dot(uSun,N), .08), low = smoothstep(f,-f,x+W); thick = smoothstep(.01,.07,T);
            face = smoothstep(f,-f,x)*smoothstep(-f,f,x+W)*smoothstep(.3*f,1.5*f,W); foot = clamp(-x/max(W,.001),0.,1.); lip = smoothstep(-f,f,x)*smoothstep(.05,.01,x)*thick;
            gSun *= (1.-rok*low*(1.-smoothstep(sun*.75, sun+.008, y))*step(.002,sun)*(.2+.8*thick))*(1.-rok*face*max(.40*thick*smoothstep(.40,.70,n2), smoothstep(.12,.0,dot(uSun,N)))); gA *= 1.-rok*(low*.60*exp(-max(y,0.)/(.8*T+.006))+face*(.12+.45*smoothstep(.5,1.,foot)))*(.25+.75*thick); vec3 e = normalize(N*mix(2.2,1.1,thick)-u+vec3(n1-.5,.6*(n2-.5),n2-.5)*1.8); N = normalize(mix(N, normalize(e+V*max(0.,.25-dot(e,V))), .9*face*rok));
          }
          #endif
          float old = clamp(K.a+(m3-.5)*.2, 0., 1.), skin = smoothstep(.22, .78, old+.50*(n2-.5)+.18*(grain-.5)), run = K.b*mix(smoothstep(.06, .56, K.b+.60*(n2-.5)-.36*(grain-.45)), 1., far), few = clamp(1.3*old-.70+.30*N.z*(1.-face)+.4*lip-1.2*run+.6*(n1-.5)+.6*(m2-.5), 0., .7);      // an old skin comes off in patches; lichen is thicker on it, and on the side that the sun of May leaves in the shade
          vec3 d = lichen(stone(grain, skin, run), b.a, mix(b.b, r.b, step(.5,n1)), few, n2, far); d *= 1.+.08*lip; d = mix(d, vec3(.272,.224,.182)*(.30+1.3*grain)*(.65+.7*n2)*(1.-.35*thick*smoothstep(.45,.6,n1)*smoothstep(.12,.02,abs(foot-.45+.6*(n2-.5)))), face*mix(.4,.8,thick)); d = mix(d, mix(vec3(.150,.104,.070), vec3(.225,.138,.084), smoothstep(.95,.5,M.b))*(.45+1.1*grain), max(.85*smoothstep(.30,.62,M.a+.5*(n2-.5)+.5*(n1-.5)), .5*smoothstep(.95,.5,M.b)));      // earth in the hollows, dark from what has rotted in it
          c = mix(c, d, rok); sl = mix(sl, mix(s1, s2, .5)*mix(.55, 1.15, skin)*(1.-.5*run), rok); ro = mix(ro, 1.-.4*run*clamp(uWet*1.25-.25,0.,1.), rok); gA *= mix(1., (1.-.12*clamp(vA.y,0.,1.))/(1.-.30*clamp(vA.y,0.,1.)), rok); }`;
/** Paints it, one step after the other. Once at the start, and again when the graphics card has lost it. */
export function weather(r, w = 2048, h = 1152) {
  const v4 = (f) => ({ value: DOMES.map((d) => new THREE.Vector4(...f(d))) }), U = { uA: v4((d) => d.slice(0, 4)), uB: v4((d) => [...d.slice(4), 0]), tG: { value: null }, tS: { value: null }, tE: { value: null }, tW: { value: null } }, T = (a, b, more) => new THREE.WebGLRenderTarget(a, b, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...more }), lie = T(650, 360, { type: THREE.HalfFloatType }), seed = T(w, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), edge = T(w, h), seep = T(1300, 720), out = T(w, h, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 }); U.tG.value = lie.texture; U.tS.value = seed.texture; U.tE.value = edge.texture; U.tW.value = seep.texture;
  for (const [t, f] of [[lie, LIE], [seed, SEED], [edge, EDGE], [seep, SEEP], [out, WEAR]]) { const q = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: U, vertexShader: V, fragmentShader: f, depthTest: false, depthWrite: false })); r.setRenderTarget(t); q.render(r); q.material.dispose(); q.dispose(); } r.setRenderTarget(null); for (const t of [lie, seed, edge, seep]) t.dispose(); return out;
}
