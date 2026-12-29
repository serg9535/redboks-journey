// The outdoor world advances with active play, not wall-clock time or a countdown.
// No phase blocks movement, marks, quests, or access to a location.
export const PHASE_MS=45_000;
export const DAY_MS=4*PHASE_MS;
export const OUTDOOR_CLOCK_KEYS=new Set(['forest','desert','ocean','farm','winter','village','meadow','garden','weather','bugs','shapes','time']);
export const PERIODS=[
 {word:'morning',ru:'Утро',color:0xffbd79,alpha:.09},
 {word:'afternoon',ru:'День',color:0xffffff,alpha:0},
 {word:'evening',ru:'Вечер',color:0xca648f,alpha:.13},
 {word:'night',ru:'Ночь',color:0x35437e,alpha:.28},
];
export const WEATHERS=['clear','cloud','rain','wind'];
export const WEATHER_RU={clear:'Ясно',cloud:'Облачно',rain:'Дождь',wind:'Ветер'};
const CYCLE_MS=DAY_MS*4;
export const normalizeWorldClock=value=>Number.isFinite(value)&&value>=0?value%CYCLE_MS:0;
export function advanceWorldClock(value,delta){
 const elapsed=Number.isFinite(delta)&&delta>=0?Math.min(delta,1000):0;
 return (normalizeWorldClock(value)+elapsed)%CYCLE_MS;
}
export function worldSky(value){
 const t=normalizeWorldClock(value);
 const p=Math.floor(t/PHASE_MS)%PERIODS.length;
 const cycle=Math.floor(t/DAY_MS);
 const weather=WEATHERS[(cycle+Math.floor(p/2))%WEATHERS.length];
 return {...PERIODS[p],period:p,weather,weatherRu:WEATHER_RU[weather],cycle};
}
