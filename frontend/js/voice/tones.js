let audio;

/** Plays short notes one after another. Tones are extra: speech carries the meaning. */
function play(...frequencies) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    audio ??= new AudioContext();
    audio.resume().catch(() => {}); // blocked until the user has interacted with the page

    frequencies.forEach((frequency, i) => {
        const start = audio.currentTime + i * 0.11;
        const tone = audio.createOscillator();
        const volume = audio.createGain();
        volume.gain.value = 0.1;
        tone.frequency.value = frequency;
        tone.connect(volume).connect(audio.destination);
        tone.start(start);
        tone.stop(start + 0.1);
    });
}

export const tones = {
    yourTurn: () => play(520, 780),
    heardYou: () => play(520),
    sent: () => play(660, 990),
    news: () => play(880),
};
