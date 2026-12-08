// Golden Hour FC — shared constants: canvas, pitch geometry, teams, acts.
// One job: every other module reads its numbers and colours from here.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Pitch rectangle in canvas pixels (the green, inside the apron).
export const PITCH = { x: 56, y: 176, w: 1168, h: 592 };
export const GOAL_W = 148;          // goal mouth height in pixels
export const GOAL_DEPTH = 26;       // how far the net box sticks out
export const CENTER = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };

// A full match: 90 game minutes over MATCH_SECONDS of real time.
export const MATCH_SECONDS = 200;
export const MINUTES_PER_SECOND = 90 / MATCH_SECONDS;

export const HOME = {
  id: 'home',
  name: 'GOLDEN HOUR FC',
  short: 'GOLD',
  shirt: '#f6a821',
  shirtShade: '#cf8410',
  shorts: '#1d2a4a',
  socks: '#f6a821',
  skin: ['#f2c79b', '#c98d5f', '#8a5a33', '#f2c79b', '#6e4525', '#c98d5f'],
  attackDir: 1, // attacks the right goal in the first half of the story
};

export const AWAY = {
  id: 'away',
  name: 'TEAL BAY UNITED',
  short: 'TEAL',
  shirt: '#12b5a5',
  shirtShade: '#0a8a7e',
  shorts: '#f4f1e6',
  socks: '#12b5a5',
  skin: ['#c98d5f', '#f2c79b', '#6e4525', '#f2c79b', '#8a5a33', '#f2c79b'],
  attackDir: -1,
};

// The four acts of the day. Every screenshot is one act; live play walks
// through them as the clock runs (dawn -> noon -> golden -> sunset).
export const ACTS = [
  {
    id: 'dawn', label: 'EARLY SUN',
    skyTop: '#7fb2e0', skyMid: '#cfe3f2', skyLow: '#ffe3b3',
    sunX: 180, sunY: 64, sunR: 30, sunCore: '#fff3c4', sunGlow: 'rgba(255,214,130,0.55)',
    grassA: '#4fae4a', grassB: '#43a040', apron: '#3c8a38',
    shadow: 'rgba(30,60,20,0.30)', shadowDx: 10, shadowDy: 4,
    stand: '#5b6f8f', crowdDim: 0.92, bannerGlow: 0,
  },
  {
    id: 'noon', label: 'MIDDAY SUN',
    skyTop: '#3f8fe0', skyMid: '#8ec9f5', skyLow: '#d8f2ff',
    sunX: 640, sunY: 40, sunR: 34, sunCore: '#ffffff', sunGlow: 'rgba(255,255,220,0.5)',
    grassA: '#57bd4e', grassB: '#4cb244', apron: '#41953d',
    shadow: 'rgba(25,55,18,0.28)', shadowDx: 3, shadowDy: 5,
    stand: '#66789a', crowdDim: 1.0, bannerGlow: 0,
  },
  {
    id: 'golden', label: 'GOLDEN AFTERNOON',
    skyTop: '#5f7fc4', skyMid: '#e8a35c', skyLow: '#ffd98f',
    sunX: 1060, sunY: 74, sunR: 32, sunCore: '#ffe9a8', sunGlow: 'rgba(255,166,66,0.6)',
    grassA: '#55a83f', grassB: '#4b9c36', apron: '#3f8433',
    shadow: 'rgba(46,42,10,0.34)', shadowDx: -14, shadowDy: 4,
    stand: '#6d5a72', crowdDim: 0.9, bannerGlow: 0.25,
  },
  {
    id: 'sunset', label: 'SUNSET — FULL TIME',
    skyTop: '#3d2f63', skyMid: '#b34a6e', skyLow: '#ff9d5c',
    sunX: 640, sunY: 118, sunR: 36, sunCore: '#ffb347', sunGlow: 'rgba(255,120,60,0.65)',
    grassA: '#4d9c3e', grassB: '#438a34', apron: '#38702c',
    shadow: 'rgba(30,20,40,0.4)', shadowDx: -20, shadowDy: 3,
    stand: '#4a3a5e', crowdDim: 0.82, bannerGlow: 1,
  },
];

// Which act a match minute belongs to (live play), and which act a staged
// screenshot uses is decided by match.js.
export function actForMinute(minute) {
  if (minute < 24) return ACTS[0];
  if (minute < 55) return ACTS[1];
  if (minute < 82) return ACTS[2];
  return ACTS[3];
}
