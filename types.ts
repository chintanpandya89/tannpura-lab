
export type Note = string;

export interface AudioState {
  isPlaying: boolean;
  activeStep: string | null;
  volume: number;
}

export interface SynthParams {
  baseFreq: number;
  detune: number;      // Cents (0-20)
  suppression: number; // dB (-60 to 0)
  jivariQ: number;     // Q Factor (1-20)
  jivariSweep: number; // Hz depth (1000-5000)
  decay: number;       // Seconds (1-10)
  bodyMix: number;     // 0-1
  scatter: number;     // Timing randomness 0-1
  harmonicGains: number[]; // Array of 0-1 values for 64 harmonics
}

export interface StepControl {
  id: keyof SynthParams;
  label: string;
  min: number;
  max: number;
  step: number;
  unit?: string;
}

export interface StepDef {
  id: string;
  title: string;
  description: string;
  controls: StepControl[];
}

export interface HarmonicsData {
  harmonic: number;
  frequency: number;
  amplitude: number;
}
