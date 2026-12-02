import { speakButton } from '../audio.js';

export function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function button(text, action, className) {
  const node = element('button', text, className);
  node.type = 'button';
  if (action) node.addEventListener('click', action);
  return node;
}

export function addSpeech(container, text) {
  const listen = button('読み上げ');
  const mount = () => {
    if (!listen.isConnected && speakButton(text, listen)) container.append(listen);
  };
  mount();
  if (!listen.parentNode) window.speechSynthesis?.addEventListener('voiceschanged', () => {
    if (container.isConnected) mount();
  }, { once: true });
}

export function ruby(word) {
  const node = element('ruby', word.w);
  node.append(element('rt', word.r));
  return node;
}

export const ranks = ['未発見', '木', '石', '鉄', 'ダイヤ'];
export const materials = ['', 'wood', 'stone', 'iron', 'diamond'];
