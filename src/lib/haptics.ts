export const vibrateShort = () => {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    // A very short haptic tick
    navigator.vibrate(20);
  }
};

export const vibrateConfirm = () => {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    // A slightly longer satisfying pulse
    navigator.vibrate(50);
  }
};
