/* The slip of paper of the night trial, 1986 (needle.js): four winds, four distances, a post at the end of each. Whoever keeps to the line finds it free: no tree, no trunk and no hill of termites stands within a truck's width of it (wood86.js, towers.js, litter/north.js), so that nothing but steering badly can stop one in the dark. Pure arithmetic. */
const { sin, cos, hypot, max, min, PI } = Math;
/** Which of the sixteen winds, how many metres. The last one ends before the flags of the roadhouse. */
export const LEGS = [[11, 110], [14, 80], [8, 70], [13, 60]], START = { s: 915, d: -8 }, POSTS = []; { let { s, d } = START; for (const [w, m] of LEGS) { const a = w * PI / 8; s -= sin(a) * m; d -= cos(a) * m; POSTS.push({ s, d }); } }      // bearing a: sin towards the east, that is minus s; cos towards the north, minus d
const LINE = [START, ...POSTS];
/** How far a place is from the lines between the posts, m. */
export function offLine(s, d) { if (s < 890 || s > 1150) return 99; let e = 99; for (let i = 1; i < LINE.length; i++) { const a = LINE[i - 1], b = LINE[i], x = b.s - a.s, y = b.d - a.d, k = max(0, min(1, ((s - a.s) * x + (d - a.d) * y) / (x * x + y * y))); e = min(e, hypot(s - a.s - k * x, d - a.d - k * y)); } return e; }
