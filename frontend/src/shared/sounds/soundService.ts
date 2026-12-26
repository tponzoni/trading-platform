// src/shared/services/soundService.ts

const clickSound =
  new Audio("/sounds/click.wav");

clickSound.volume = 0.05;

const loadedSound =
  new Audio("/sounds/loaded.wav");

loadedSound.volume = 0.05;

let emergencyContext:
  AudioContext | undefined;

let emergencyInterval:
  ReturnType<typeof setInterval> | undefined;

function playEmergencyBurst(
  context: AudioContext
): void {
  const start =
    context.currentTime;

  [660, 440, 660].forEach(
    (frequency, index) => {
      const oscillator =
        context.createOscillator();
      const gain =
        context.createGain();
      const toneStart =
        start + index * 0.18;

      oscillator.type =
        "square";
      oscillator.frequency.setValueAtTime(
        frequency,
        toneStart
      );
      gain.gain.setValueAtTime(
        0,
        toneStart
      );
      gain.gain.linearRampToValueAtTime(
        0.035,
        toneStart + 0.015
      );
      gain.gain.linearRampToValueAtTime(
        0,
        toneStart + 0.14
      );
      oscillator.connect(
        gain
      );
      gain.connect(
        context.destination
      );
      oscillator.start(
        toneStart
      );
      oscillator.stop(
        toneStart + 0.15
      );
    }
  );
}

export function startEmergencyAlarm():
  void {
  if (emergencyInterval !== undefined) {
    return;
  }

  emergencyContext ??=
    new AudioContext();

  const context =
    emergencyContext;

  void context.resume()
    .then(() => playEmergencyBurst(context))
    .catch(() => undefined);

  emergencyInterval =
    setInterval(() => {
      void context.resume()
        .then(() => playEmergencyBurst(context))
        .catch(() => undefined);
    }, 1400);
}

export function stopEmergencyAlarm():
  void {
  if (emergencyInterval === undefined) {
    return;
  }

  clearInterval(
    emergencyInterval
  );
  emergencyInterval =
    undefined;
}

export function playClick(): void {

  clickSound.currentTime = 0;

  void clickSound.play();

}

export function playLoaded(): void {

  loadedSound.currentTime = 0;

  void loadedSound.play();

}