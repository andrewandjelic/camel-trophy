/* Any place, any camera: node g3.mjs <prefix> name=expr ... ; expr runs in the page, then a picture is taken. */
import { open } from './cdp.mjs';
const [, , pre, ...jobs] = process.argv, c = await open(`http://localhost:${process.env.PORT || 8093}/`, { w: +(process.env.W || 1280), h: +(process.env.H || 800), port: 9500 + (process.pid % 90) });
try { await c.until('window.ready===true', 25000); await c.ev('G.S.mute=true; window.at=(i,s,d=0,cam=0)=>{G.begin(i); document.getElementById("brief").style.display="none"; if(s!=null){G.truck.place(s,d); for(let k=0;k<200;k++) G.truck.step(1/240);} G.S.cam=cam; G.S.snap=1;}; window.stand=(s,d,S,D,p=-.05,h=0)=>{const w=G.world,a=w.at(s,d),b=w.at(S,D); if(G.S.mode!=="foot"){G.tap("KeyE")} const f=G.foot; f.x=a.x; f.z=a.z; f.y=w.height(a.x,a.z)+h; f.yaw=Math.atan2(b.x-a.x,b.z-a.z); f.pitch=p;}');
  for (const j of jobs) { const i = j.indexOf('='); if (i > 0) await c.ev(j.slice(i + 1)); await c.sleep(1200); await c.shot(`${pre}-${i > 0 ? j.slice(0, i) : j}.jpg`); } } catch (e) { console.log('ERR', e.message); }
console.log(c.logs.slice(0, 12).join('\n')); await c.close();
