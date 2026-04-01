export const clamp = (value: number, min: number, max: number): number => {
  return Math.min(Math.max(value, min), max);
};

export const lerp = (start: number, end: number, amount: number): number => {
  return start + (end - start) * amount;
};

export const createSeededRandom = (seed: number): (() => number) => {
  let value = seed >>> 0;

  return () => {
    value += 0x6d2b79f5;
    let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
};

export const sampleSignedNoise = (seed: number, time: number): number => {
  const primary = Math.sin(seed * 12.9898 + time * 0.27);
  const secondary = Math.sin(seed * 5.123 + time * 0.11 + primary * 0.4);
  return primary * 0.65 + secondary * 0.35;
};
