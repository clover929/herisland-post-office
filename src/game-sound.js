import { createIslandAudio } from './island-audio.js';
import { createWebsiteMusic } from './website-music.js';

const SOUND_KEY = 'herisland-sound-enabled';

export function connectGameSound() {
  const music = createWebsiteMusic();
  const ambience = createIslandAudio();
  let enabled = true;
  try { enabled = localStorage.getItem(SOUND_KEY) !== 'off'; } catch { /* private browsing */ }
  const controls = [...document.querySelectorAll('[data-game-sound]')];

  function apply() {
    music.setEnabled(enabled);
    ambience.setEnabled(enabled);
    for (const control of controls) {
      control.setAttribute('aria-pressed', String(enabled));
      control.setAttribute('aria-label', enabled ? '关闭游戏声音' : '开启游戏声音');
      control.querySelector('use').setAttribute('href', enabled ? '#i-sound' : '#i-silent');
      control.querySelector('span').textContent = enabled ? '声音开启' : '声音关闭';
    }
  }

  function unlock() {
    if (!enabled) return;
    void music.unlock();
    void ambience.unlock();
  }

  for (const control of controls) {
    control.addEventListener('click', () => {
      enabled = !enabled;
      apply();
      try { localStorage.setItem(SOUND_KEY, enabled ? 'on' : 'off'); } catch { /* private browsing */ }
      unlock();
    });
  }
  window.addEventListener('pagehide', (event) => {
    if (!event.isTrusted || event.persisted) return;
    music.dispose();
    ambience.dispose();
  });
  apply();
  return { unlock, update: ambience.update };
}
