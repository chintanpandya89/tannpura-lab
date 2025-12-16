
import { StepDef, SynthParams } from './types';

// Base frequencies
export const NOTES: Record<string, number> = {
  'C': 130.81, 'C#': 138.59, 'D': 146.83, 'D#': 155.56,
  'E': 164.81, 'F': 174.61, 'F#': 185.00, 'G': 196.00,
  'G#': 207.65, 'A': 220.00, 'A#': 233.08, 'B': 246.94,
};

export const NOTE_KEYS = Object.keys(NOTES);

// Generate default harmonic gains (1/n decay with Tanpura formant characteristics)
const generateDefaultHarmonics = () => {
    return Array.from({length: 64}, (_, i) => {
        const n = i + 1;
        let amp = 1.0 / n;
        
        // Apply Tanpura Jivari profile defaults
        if (n >= 8 && n <= 24) amp *= 2.5; // Strong mid buzz
        if (n >= 30 && n < 50) amp *= 1.8; // High air
        
        return Math.min(1, amp);
    });
};

export const DEFAULT_PARAMS: SynthParams = {
  baseFreq: 138.59,
  detune: 3.5,
  suppression: -12,
  jivariQ: 8.0,
  jivariSweep: 24, 
  decay: 5.0,
  bodyMix: 0.5,
  scatter: 0.05,
  harmonicGains: generateDefaultHarmonics()
};

export const COLORS = {
  primary: '#d97706',
  secondary: '#78350f',
  accent: '#92400e',
  grid: '#e7e5e4',
  text: '#44403c',
};

export const STEPS: StepDef[] = [
  {
    id: 'sine',
    title: '1. Sine Wave (Continuous)',
    description: 'A single frequency oscillating indefinitely. It creates a pure, thin tone with no overtones.',
    controls: []
  },
  {
    id: 'harmonics',
    title: '2. Harmonics (Continuous)',
    description: 'We generate a complex Sawtooth wave to produce a rich spectrum of partials up to the 64th harmonic.',
    controls: [
       { id: 'detune', label: 'Detune Check', min: 0, max: 15, step: 0.1, unit: 'c' }
    ]
  },
  {
    id: 'band',
    title: '3. The Band (Continuous)',
    description: 'We stack 3 oscillators with micro-detuning to create a "Chorus" effect and phase cancellation.',
    controls: [
      { id: 'detune', label: 'Detune Amount', min: 0, max: 15, step: 0.1, unit: 'c' }
    ]
  },
  {
    id: 'spectral',
    title: '4. Spectral Sculpting',
    description: 'Manually shape the timbre. Interact with the harmonic "string" below to boost or cut specific frequency regions. Pulling one harmonic pulls its neighbors.',
    controls: [
       { id: 'detune', label: 'Detune', min: 0, max: 15, step: 0.1, unit: 'c' }
    ]
  },
  {
    id: 'jivari',
    title: '5. Jivari LFO (Continuous)',
    description: 'Demonstrating the bridge resonance with a slow LFO sweep. Adjust Q to hear the sharpness.',
    controls: [
        { id: 'jivariQ', label: 'Bridge Sharpness (Q)', min: 1, max: 20, step: 0.5 },
        { id: 'suppression', label: 'Fund. Suppression', min: -40, max: 0, step: 1, unit: 'dB' }
    ]
  },
  {
    id: 'damping',
    title: '6. String Pluck (Impulse)',
    description: 'A single pluck. The brightness decays faster than the volume, creating the characteristic "Formant Sweep".',
    controls: [
        { id: 'decay', label: 'String Sustain', min: 1, max: 10, step: 0.5, unit: 's' },
        { id: 'jivariQ', label: 'Bridge Sharpness', min: 1, max: 20, step: 0.5 }
    ]
  },
  {
    id: 'resonance',
    title: '7. Body Resonance (Impulse)',
    description: 'A single pluck played through the hollow Gourd (Tumba), adding woody mid-range warmth.',
    controls: [
        { id: 'bodyMix', label: 'Body Resonance', min: 0, max: 1, step: 0.05 },
        { id: 'decay', label: 'Sustain', min: 1, max: 10, step: 0.5, unit: 's' }
    ]
  },
  {
    id: 'drone',
    title: '8. Full Tanpura Drone',
    description: 'The complete instrument: 4 strings tuned to Pa, High-Sa, High-Sa, Sa (n).',
    controls: [
        { id: 'scatter', label: 'Human Timing', min: 0, max: 0.2, step: 0.01 },
        { id: 'decay', label: 'Global Sustain', min: 2, max: 8, step: 0.5, unit: 's' }
    ]
  },
];
