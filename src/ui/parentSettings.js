import {
  CHARACTER_GROUPS, CHARACTER_SCALES_KEY, CHARACTER_SCALES_CHANGED, getCharacterScales, setCharacterScale,
  DEV_MODE_KEY, getDevMode, getPlayTimer, matchesParentPin, PLAY_TIMER_KEY, setDevMode, setPlayTimer,
} from '../data/settings.js';
import './parentSettings.css';
import { getVoiceAnswerAllowed, setVoiceAnswerAllowed } from '../data/voiceAnswerSettings.js';
import { AUDIO_GROUPS, getAudioSettings, setAudioSetting } from '../data/audioSettings.js';

export const DEV_MODE_CHANGED = 'developer-mode-changed';

export function installParentSettings(game) {
  const byId = (id) => document.getElementById(id);
  const dialog = byId('game-settings');
  const title = byId('game-settings-title');
  const close = byId('close-game-settings');
  const parentSection = byId('parent-settings-section');
  const pinForm = byId('parent-pin-form');
  const pin = byId('parent-pin');
  const pinError = byId('parent-pin-error');
  const controls = byId('parent-controls');
  const dev = byId('developer-mode');
  const timerForm = byId('play-timer-form');
  const minutes = byId('play-timer-minutes');
  const disable = byId('disable-play-timer');
  const clock = byId('play-time');
  const clockValue = byId('play-time-value');
  const expiredMessage = byId('play-time-expired');
  let clockTimeout;
  const scalePanel = document.createElement('fieldset');
  scalePanel.className = 'character-settings';
  const legend = document.createElement('legend');
  legend.textContent = 'Размер персонажей на карте';
  scalePanel.append(legend);
  const scaleInputs = CHARACTER_GROUPS.map((group, i) => {
    const label = document.createElement('label');
    label.textContent = ['Редбок', 'Жители', 'Монстры'][i];
    const input = document.createElement('input');
    Object.assign(input, { type: 'range', min: '75', max: '200', step: '25', id: `scale-${group}` });
    const output = document.createElement('output');
    output.htmlFor = input.id;
    label.append(input, output); scalePanel.append(label);
    input.addEventListener('input', () => {
      if (controls.hidden || !dialog.open) return;
      setCharacterScale(group, Number(input.value) / 100);
      output.value = `${input.value}%`;
      game.events.emit(CHARACTER_SCALES_CHANGED);
    });
    return { group, input, output };
  });
  const refreshScales = () => {
    const values = getCharacterScales();
    for (const { group, input, output } of scaleInputs) { input.value = values[group] * 100; output.value = `${input.value}%`; }
  };
  const resetScales = document.createElement('button');
  resetScales.type = 'button'; resetScales.textContent = 'Обычный размер';
  resetScales.addEventListener('click', () => {
    for (const group of CHARACTER_GROUPS) setCharacterScale(group, 1);
    refreshScales(); game.events.emit(CHARACTER_SCALES_CHANGED);
  });
  scalePanel.append(resetScales); controls.append(scalePanel);

  const audioPanel=document.createElement('fieldset');
  audioPanel.className='character-settings';
  const audioLegend=document.createElement('legend');audioLegend.textContent='Громкость звука';audioPanel.append(audioLegend);
  const audioInputs=AUDIO_GROUPS.map((group,i)=>{
    const label=document.createElement('label');label.textContent=['Голос','Музыка','Эффекты'][i];
    const input=document.createElement('input');Object.assign(input,{type:'range',min:'0',max:'100',step:'10',id:'audio-'+group});
    const output=document.createElement('output');output.htmlFor=input.id;
    input.addEventListener('input',()=>{
      if(controls.hidden||!dialog.open)return;
      setAudioSetting(group,Number(input.value)/100);output.value=input.value+'%';
    });
    label.append(input,output);audioPanel.append(label);return {group,input,output};
  });
  const refreshAudio=()=>{const values=getAudioSettings();for(const {group,input,output} of audioInputs){input.value=Math.round(values[group]*100);output.value=input.value+'%';}};
  const voiceLabel=document.createElement('label');
  voiceLabel.textContent='Голосовые ответы (только на устройстве, без отправки аудио)';
  const voiceInput=document.createElement('input');Object.assign(voiceInput,{type:'checkbox',id:'local-voice-answer'});
  voiceInput.addEventListener('change',()=>{if(controls.hidden||!dialog.open)return;setVoiceAnswerAllowed(voiceInput.checked);});
  voiceLabel.prepend(voiceInput);audioPanel.append(voiceLabel);
  controls.append(audioPanel);

  function openSettings() {
    if (dialog.open) return;
    pin.value = '';
    pinError.hidden = true;
    pin.removeAttribute('aria-invalid');
    pinForm.hidden = false;
    controls.hidden = true;
    game.pause();
    window.speechSynthesis?.cancel();
    parentSection.open = !expiredMessage.hidden;
    dialog.showModal();
    if (!expiredMessage.hidden) pin.focus();
    else { title.focus({ preventScroll: true }); dialog.scrollTop = 0; }
  }

  function refreshClock() {
    clearTimeout(clockTimeout);
    const timer = getPlayTimer();
    const remaining = timer ? Math.max(0, timer.endsAt - Date.now()) : 0;
    const expired = Boolean(timer && remaining === 0);
    clock.hidden = !timer;
    if (timer) {
      const seconds = Math.ceil(remaining / 1000);
      clockValue.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
      if (!expired) clockTimeout = setTimeout(refreshClock, remaining % 1000 || 1000);
    }
    expiredMessage.hidden = !expired;
    title.textContent = expired ? 'Время вышло' : 'Меню';
    close.hidden = expired;
    disable.disabled = !timer;
    if (expired) { parentSection.open = true; openSettings(); }
    return expired;
  }

  function closeSettings() {
    if (!refreshClock()) dialog.close();
  }

  byId('open-game-settings').addEventListener('click', () => {
    refreshClock();
    openSettings();
  });
  close.addEventListener('click', closeSettings);
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeSettings();
  });
  dialog.addEventListener('close', () => {
    if (refreshClock() || dialog.open) return;
    for (const scene of game.scene.getScenes(true)) scene.input.keyboard?.resetKeys();
    game.resume();
  });
  for (const event of ['keydown', 'keyup']) {
    dialog.addEventListener(event, (keyEvent) => keyEvent.stopPropagation());
  }

  pinForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!matchesParentPin(pin.value)) {
      pinError.hidden = false;
      pin.setAttribute('aria-invalid', 'true');
      pin.select();
      return;
    }
    pin.value = '';
    pinForm.hidden = true;
    controls.hidden = false;
    refreshScales();
    refreshAudio();
    voiceInput.checked=getVoiceAnswerAllowed();
    dev.checked = getDevMode();
    minutes.value = getPlayTimer()?.minutes ?? '';
    minutes.setCustomValidity('');
    refreshClock();
    dev.focus();
  });

  dev.addEventListener('change', () => {
    if (controls.hidden || !dialog.open) return;
    setDevMode(dev.checked);
    game.events.emit(DEV_MODE_CHANGED);
  });
  minutes.addEventListener('input', () => minutes.setCustomValidity(''));
  timerForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (controls.hidden || !dialog.open) return;
    if (setPlayTimer(minutes.valueAsNumber)) {
      closeSettings();
    } else {
      minutes.setCustomValidity('Введите лимит в минутах.');
      minutes.reportValidity();
    }
  });
  disable.addEventListener('click', () => {
    if (controls.hidden || !dialog.open) return;
    setPlayTimer(0);
    closeSettings();
  });

  document.addEventListener('visibilitychange', refreshClock);
  window.addEventListener('pageshow', refreshClock);
  window.addEventListener('storage', ({ key }) => {
    if (key === CHARACTER_SCALES_KEY || key === null) { refreshScales(); game.events.emit(CHARACTER_SCALES_CHANGED); }
    if (key === PLAY_TIMER_KEY || key === null) refreshClock();
    if (key === DEV_MODE_KEY || key === null) {
      dev.checked = getDevMode();
      game.events.emit(DEV_MODE_CHANGED);
    }
  });
  refreshClock();
}
