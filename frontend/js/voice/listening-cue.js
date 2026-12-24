let audio;

/** Plays a short tone when the microphone opens, so users know when to talk. */
export function playListeningCue() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    audio ??= new AudioContext();
    audio.resume().catch(() => {}); // blocked until the user has interacted with the page

    const tone = audio.createOscillator();
    const volume = audio.createGain();
    volume.gain.value = 0.1;
    tone.frequency.value = 880;
    tone.connect(volume).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + 0.12);
}
