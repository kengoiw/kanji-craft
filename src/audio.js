export function speakButton(text, button) {
  if (!('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window)) return;
  const voices = window.speechSynthesis.getVoices();
  const voice = voices.find(item => item.localService && /^ja(?:[-_]|$)/i.test(item.lang));
  if (!voice) return;
  button.addEventListener('click', () => {
    const speech = new SpeechSynthesisUtterance(text);
    speech.voice = voice;
    speech.lang = 'ja-JP';
    speech.rate = 0.9;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(speech);
  });
  return button;
}