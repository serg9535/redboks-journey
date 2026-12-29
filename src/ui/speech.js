// Произношение английских слов через Web Speech API (встроен в браузер,
// Наличие голосов и офлайн-работа зависят от браузера и устройства.
// Этап Presentation из брифа: картинка + слово + озвучка.
import { getAudioSettings } from '../data/audioSettings.js';
export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

export function speak(text, lang = 'en-US') {
  if (!canSpeak || !text) return;
  const {voice:volume}=getAudioSettings();
  if(volume===0){window.speechSynthesis.cancel();return;}
  const utterance = new SpeechSynthesisUtterance(text.toLowerCase());
  utterance.lang = lang;
  utterance.rate = 0.8;
  utterance.volume=volume;
  const language = lang.split('-')[0];
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith(language));
  if (voice) utterance.voice = voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

// Английские слова в репликах NPC пишутся ЗАГЛАВНЫМИ (см. npcs.js) — их и озвучиваем.
export function englishWordsIn(line) {
  return line.match(/\b[A-Z]{2,}\b/g) ?? [];
}
