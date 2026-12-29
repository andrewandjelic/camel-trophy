/* You, on foot, in her mirrors. The eye has no body in the picture of the game, so whoever walked up to a mirror (rear.js) found nobody in it. Now somebody stands there: like those of the convoy (men.js), but in the clothes of whoever drives, on legs that go by themselves (gait.js). He is where the eye is, looks where it looks and is drawn into the small pictures only.
 *   const self = new Self({ scene, world, soil, much });  self.like = men      whose light, wet and snow are his as well
 *   self.step(dt, foot, who)      once a picture; foot: null as long as nobody is out there; who: 'him', 'her' or 'blond' */
import { Men, looks } from './men.js'; import { Gait } from './gait.js'; import { POSTURE } from './postures.js'; import { numbers } from './road/bodies.js'; import { ANDES, clamp } from './world.js';
const { sin, cos, abs, PI } = Math, EYES = 0.105, STOOD = [0, 0, 0, 0];      // EYES: so far before the middle of his body his eyes are, m
/** What the three wear, as figure.js, blond.js and her.js paint it. tall: so that the eyes of the two men are as high as the eye of the game, 1.68 m. */
const WEAR = {
  blond: { tall: 1.80, stout: 1.10, skin: '#c9956f', hair: '#b8935a', long: 1, hat: 'felt', crown: ['#67625a', '#45403a'], shirt: ANDES ? ['#43523f', '#2f3a2c'] : ['#6a6348', '#4c4734'], pants: '#958158', scarf: '#dba21e' },
  him: { tall: 1.80, stout: 1.00, skin: '#a86f49', hair: '#3a281c', long: 0, hat: 'felt', crown: ['#8a7850', '#5f5236'], shirt: ANDES ? ['#857349', '#5f5234'] : ['#b39a68', '#877349'], pants: '#8d7a50', scarf: ANDES ? '#5a4d38' : '' },
  her: { she: true, tall: 1.72, stout: 0.96, skin: '#cda386', hair: '#b0532a', long: 1, hat: '', crown: ['#b0532a', '#7c3a1e'], shirt: ANDES ? ['#b8842a', '#7c581b'] : ['#cf9526', '#94691a'], shorts: !ANDES, pants: ANDES ? '#5d574c' : '#a8906a', scarf: '' } };
export class Self {
  constructor({ scene, world, soil, much }) {
    this.w = world; this.list = Object.keys(WEAR).map((who, id) => { const L = { ...looks(4), belly: 0, bald: false, beard: 0, glasses: false, she: false, shorts: false, check: false, camera: false, towel: false, top: ANDES ? 'wool' : who === 'her' ? 'tee' : 'shirt', sleeves: 1, boots: '#5a3a22', gloves: true, glove: ['#957749', '#5f482a'], dirt: 0.6, dice: 0.5, ...WEAR[who], id: 4 }, f = { id, key: who, look: L, tall: L.tall, who: 'man', beast: false, x: 0, y: 0, z: 0, yaw: 0, sit: 0, seat: 0, gaze: 0, there: 1, hop: 0, head: 0, dice: 0.5, ph: 0, A: 0, run: 0, pose: Float32Array.from([...POSTURE.rest.a, 0, 0, 0]), bow: 0, tip: 0, mess: 0, hold: 9, bare: 0 }; f.gait = new Gait(f); return f; });
    const m = this.men = new Men({ scene, list: this.list, soil, much }); for (const step of m.make()) void step; m.mesh.castShadow = false; m.mesh.material.defines = { ...m.mesh.material.defines, OWNSNOW: '' }; m.mesh.onBeforeRender = () => m.mesh.geometry.setDrawRange(...(this.f || this.list[0]).f); m.index.array.set(m.all); m.group.remove(m.spots.mesh);      // OWNSNOW: fresh snow lies on his hat, not on whatever faces up (jungle.js), or his thighs turned white and brown again at every step
    /** Where his boots come down: on the ground, or, on a log, a ladder or the raft, as high as he stands. */
    this.H = { floor: (x, z) => { const h = world.height(x, z), y = this.f.y; return abs(h - y) < 0.45 ? h : y; }, mud: (x, z) => { const o = world.ground(x, z, 1e9, (this.o ||= {})); return o.deck ? 0 : o.soft; } };
  }
  step(dt, foot, who) {
    const f = foot && (this.list.find((q) => q.key === who) || this.list[0]); if (this.f && this.f !== f) this.f.gait.rest(); this.f = f; if (!f) return; const a = foot.yaw, low = clamp(-foot.pitch, -0.6, 0.9); f.yaw = a - PI / 2; f.x = foot.x - EYES * sin(a); f.z = foot.z - EYES * cos(a); f.y = foot.y; f.bow = 0.8 * low; f.gait.stand(STOOD, 1); f.gait.step(f, dt, foot.vx || 0, foot.vz || 0, this.H);
  }
  /** For her mirrors: only there he is. */
  aft(R) {
    const { men: m, f } = this; if (f ? !R.sees(f.x, f.y + 0.9, f.z, 1.3) : !R.warming) return; const U = m.U, L = this.like?.U; if (L) for (const k of ['uDamp', 'uHour', 'uGust', 'uFlake']) U[k].value = L[k].value; U.uT.value = (U.uT.value + 0.02) % 3600; U.uEye.value.copy(R.eye); if (f) { numbers(m.state, f); m.tex.needsUpdate = true; } R.show(m.group);
  }
}
