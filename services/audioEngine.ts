
import { SynthParams } from '../types';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  
  // Active nodes are those currently making sound.
  private activeNodes: AudioNode[] = [];
  
  // Reverb Impulse
  private reverbBuffer: AudioBuffer | null = null;
  
  // Cached PeriodicWave (64 harmonics) - Default Tanpura
  private tanpuraWave: PeriodicWave | null = null;
  
  // Cache for the current custom wave to avoid rebuilding it every frame in loops
  private cachedCustomWave: PeriodicWave | null = null;
  private cachedGains: number[] | null = null;

  // Track oscillators specifically for live spectral updating
  private spectralOscs: OscillatorNode[] = [];

  // Store current params to allow loops (like Drone) to pick up live changes
  private currentParams: SynthParams | null = null;

  // Scheduler State
  private isPlayingSequence = false;
  private nextNoteTime = 0;
  private schedulerTimer: number | null = null; 
  private scheduleAheadTime = 0.1;

  // Live Params Tracking
  private liveParams: {
    filters: BiquadFilterNode[];
    oscs: OscillatorNode[];
  } = { filters: [], oscs: [] };

  // --- Initialization ---

  public init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)({
        latencyHint: 'playback'
      });
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.5;
      this.masterGain.connect(this.ctx.destination);
      this.reverbBuffer = this.createImpulseResponse(4.0, 3.0);
    }
    
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // --- Waveform Generation ---

  private getTanpuraWave(ctx: AudioContext): PeriodicWave {
    if (this.tanpuraWave) return this.tanpuraWave;
    // Fallback to generating default if not cached
    return this.createCustomWave(ctx, this.generateDefaultHarmonics());
  }

  // Generate default internal array if needed (matching constants)
  private generateDefaultHarmonics(): number[] {
      return Array.from({length: 64}, (_, i) => {
        const n = i + 1;
        let amp = 1.0 / n;
        if (n >= 8 && n <= 24) amp *= 2.5; 
        if (n >= 30 && n < 50) amp *= 1.8;
        return Math.min(1, amp);
    });
  }

  private createCustomWave(ctx: AudioContext, gains: number[]): PeriodicWave {
    const numHarmonics = gains.length;
    const real = new Float32Array(numHarmonics + 1); // +1 because index 0 is DC
    const imag = new Float32Array(numHarmonics + 1);

    real[0] = 0;
    imag[0] = 0;

    for (let i = 0; i < numHarmonics; i++) {
        // index i corresponds to harmonic i+1
        imag[i + 1] = gains[i]; 
        real[i + 1] = 0;
    }

    return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
  }

  private createImpulseResponse(duration: number, decay: number): AudioBuffer {
    const sampleRate = this.ctx!.sampleRate;
    const length = sampleRate * duration;
    const impulse = this.ctx!.createBuffer(2, length, sampleRate);
    const l = impulse.getChannelData(0);
    const r = impulse.getChannelData(1);
    
    let lastL = 0, lastR = 0;
    for (let i = 0; i < length; i++) {
      const whiteL = Math.random() * 2 - 1;
      const whiteR = Math.random() * 2 - 1;
      lastL = (lastL + (0.02 * whiteL)) / 1.02;
      lastR = (lastR + (0.02 * whiteR)) / 1.02;
      const env = Math.pow(1 - i / length, decay);
      l[i] = lastL * env * 2.0;
      r[i] = lastR * env * 2.0;
    }
    return impulse;
  }

  // --- Stop ---

  public stopAll() {
    this.isPlayingSequence = false;
    if (this.schedulerTimer) {
        cancelAnimationFrame(this.schedulerTimer);
        this.schedulerTimer = null;
    }

    const now = this.ctx?.currentTime || 0;
    
    // Clear tracking lists
    const nodesToKill = [...this.activeNodes];
    this.activeNodes = []; 
    this.liveParams = { filters: [], oscs: [] };
    this.spectralOscs = []; // Clear spectral references

    nodesToKill.forEach(node => {
      try {
        if (node instanceof GainNode) {
             node.gain.cancelScheduledValues(now);
             node.gain.setTargetAtTime(0, now, 0.05);
        }
        if (node instanceof OscillatorNode) {
             try { node.stop(now + 0.2); } catch(e) {}
        }
      } catch (e) { }
    });

    setTimeout(() => {
        nodesToKill.forEach(node => {
            try { node.disconnect(); } catch(e){}
        });
    }, 250);
  }

  // --- Live Update ---

  public updateLiveParams(params: SynthParams) {
     this.currentParams = params;
     const now = this.ctx?.currentTime || 0;
     this.liveParams.filters.forEach(f => {
         if (f.type === 'lowpass') f.Q.setTargetAtTime(params.jivariQ, now, 0.1);
         if (f.type === 'lowshelf') f.gain.setTargetAtTime(params.suppression, now, 0.1);
     });
  }

  public updateHarmonics(gains: number[]) {
      // Update local storage so loops pick it up
      if (this.currentParams) {
          this.currentParams = { ...this.currentParams, harmonicGains: gains };
      }
      
      if (!this.ctx || this.spectralOscs.length === 0) return;
      
      const newWave = this.createCustomWave(this.ctx, gains);
      this.cachedCustomWave = newWave;
      this.cachedGains = gains;

      this.spectralOscs.forEach(osc => {
          try {
              osc.setPeriodicWave(newWave);
          } catch(e) {
              // Ignore if osc stopped
          }
      });
  }

  // Helper to get efficient wave
  private getWaveForParams(params: SynthParams): PeriodicWave {
      if (this.cachedCustomWave && this.cachedGains === params.harmonicGains) {
          return this.cachedCustomWave;
      }
      const wave = this.createCustomWave(this.ctx!, params.harmonicGains);
      this.cachedCustomWave = wave;
      this.cachedGains = params.harmonicGains;
      return wave;
  }

  // --- Play Methods ---

  public playSine(params: SynthParams) {
    this.init(); this.stopAll(); this.currentParams = params;
    this.triggerInternal(params.baseFreq, this.ctx!.currentTime, params, { type: 'sine', continuous: true });
  }

  public playHarmonics(params: SynthParams) {
    this.init(); this.stopAll(); this.currentParams = params;
    // Step 2: Use default complex wave, or we could use custom. 
    // Description says "Complex Sawtooth". Let's stick to the generated one for consistency if user edited it.
    const wave = this.getWaveForParams(params);
    this.triggerInternal(params.baseFreq, this.ctx!.currentTime, params, { 
        type: 'custom', 
        wave, 
        continuous: true,
        trackSpectral: true 
    });
  }

  public playBand(params: SynthParams) {
    this.init(); this.stopAll(); this.currentParams = params;
    const wave = this.getWaveForParams(params);
    this.triggerInternal(params.baseFreq, this.ctx!.currentTime, params, { 
        type: 'custom', 
        wave,
        detune: true, 
        continuous: true,
        trackSpectral: true
    });
  }
  
  public playSpectral(params: SynthParams) {
    this.init(); this.stopAll(); this.currentParams = params;
    const wave = this.getWaveForParams(params);
    this.triggerInternal(params.baseFreq, this.ctx!.currentTime, params, { 
        type: 'custom', 
        wave, 
        detune: true, 
        continuous: true,
        trackSpectral: true
    });
  }

  public playJivari(params: SynthParams) {
    this.init(); this.stopAll(); this.currentParams = params;
    const wave = this.getWaveForParams(params);
    this.triggerInternal(params.baseFreq, this.ctx!.currentTime, params, { 
        type: 'custom', 
        wave,
        detune: true, 
        weakFund: true, 
        jivari: true, 
        continuous: true,
        trackSpectral: true 
    });
  }

  public playDamping(params: SynthParams) {
    this.init(); this.stopAll(); this.currentParams = params;
    const wave = this.getWaveForParams(params);
    this.triggerInternal(params.baseFreq, this.ctx!.currentTime, params, { 
        type: 'custom', 
        wave,
        detune: true, 
        weakFund: true, 
        jivari: true, 
        envelope: true 
    });
  }

  public playResonance(params: SynthParams) {
    this.init(); this.stopAll(); this.currentParams = params;
    const wave = this.getWaveForParams(params);
    this.triggerInternal(params.baseFreq, this.ctx!.currentTime, params, { 
        type: 'custom', 
        wave,
        detune: true, 
        weakFund: true, 
        jivari: true, 
        envelope: true, 
        body: true 
    });
  }

  public playFullDrone(params: SynthParams) {
    this.init(); this.stopAll(); this.currentParams = params;
    this.nextNoteTime = this.ctx!.currentTime + 0.1;
    this.isPlayingSequence = true;

    // Pa(n), Sa(n+1), Sa(n+1), Sa(n)
    const strings = [
      { freq: params.baseFreq * 1.5, offset: 0 },
      { freq: params.baseFreq * 2.0, offset: 1.8 },
      { freq: params.baseFreq * 2.0, offset: 3.6 },
      { freq: params.baseFreq * 1.0, offset: 5.4 }
    ];
    
    const cycleDur = 7.2;
    const schedule = () => {
        if (!this.isPlayingSequence) return;
        
        // Use latest params (for live updating scatter/decay/harmonics)
        const p = this.currentParams || params;
        const currentWave = this.getWaveForParams(p);

        while (this.nextNoteTime < this.ctx!.currentTime + this.scheduleAheadTime + 0.1) {
            strings.forEach((str, i) => {
                const scatter = (Math.random() - 0.5) * p.scatter;
                const time = this.nextNoteTime + str.offset + scatter;
                
                // Recalculate freqs based on current baseFreq if that changed live
                // (Though baseFreq change usually triggers restart in App.tsx)
                const freq = (str.freq / params.baseFreq) * p.baseFreq;

                if (time >= this.ctx!.currentTime) {
                    this.triggerInternal(freq, time, p, {
                        type: 'custom',
                        wave: currentWave,
                        detune: true,
                        weakFund: true,
                        jivari: true,
                        envelope: true,
                        body: true,
                        reverb: true,
                        duration: p.decay + 1.0 
                    });
                }
            });
            this.nextNoteTime += cycleDur;
        }
        this.schedulerTimer = requestAnimationFrame(schedule);
    };
    schedule();
  }
  
  // --- Core Synthesis ---
  
  private triggerInternal(
      freq: number, 
      startTime: number, 
      params: SynthParams,
      opts: {
          type: OscillatorType | 'custom',
          wave?: PeriodicWave, // Override wave
          continuous?: boolean,
          detune?: boolean,
          weakFund?: boolean,
          jivari?: boolean,
          envelope?: boolean,
          body?: boolean,
          reverb?: boolean,
          duration?: number,
          trackSpectral?: boolean
      }
  ) {
    const ctx = this.ctx!;
    const t = startTime; 
    const duration = opts.continuous ? 9999 : (opts.duration || params.decay);

    // 1. SOURCE
    const sourceGain = ctx.createGain();
    sourceGain.gain.value = 1.0;
    
    const oscs: OscillatorNode[] = [];
    // Use provided wave, or cached default, or null
    let wave = opts.wave;
    if (!wave && opts.type === 'custom') {
        wave = this.getTanpuraWave(ctx);
    }

    const createOsc = (f: number, d: number) => {
        const osc = ctx.createOscillator();
        if (wave) {
            osc.setPeriodicWave(wave);
        } else {
            osc.type = opts.type as OscillatorType;
        }
        osc.frequency.value = f;
        osc.detune.value = d;
        osc.start(t);
        if (!opts.continuous) {
            osc.stop(t + duration + 3.0); 
        }
        return osc;
    };

    if (opts.detune) {
        oscs.push(createOsc(freq, 0));
        oscs.push(createOsc(freq, -params.detune));
        oscs.push(createOsc(freq, params.detune * 1.2));
        sourceGain.gain.value = 0.3; 
    } else {
        oscs.push(createOsc(freq, 0));
    }

    oscs.forEach(o => o.connect(sourceGain));
    this.liveParams.oscs.push(...oscs); 
    
    if (opts.trackSpectral) {
        this.spectralOscs.push(...oscs);
    }

    let currentOut: AudioNode = sourceGain;

    // 2. WEAK FUNDAMENTAL
    if (opts.weakFund) {
        const fundAttenuator = ctx.createBiquadFilter();
        fundAttenuator.type = 'lowshelf';
        fundAttenuator.frequency.value = freq * 1.5; 
        fundAttenuator.gain.value = params.suppression; 
        
        const airBoost = ctx.createBiquadFilter();
        airBoost.type = 'highshelf';
        airBoost.frequency.value = 4000;
        airBoost.gain.value = 5;

        currentOut.connect(fundAttenuator);
        fundAttenuator.connect(airBoost);
        currentOut = airBoost;
        
        this.activeNodes.push(fundAttenuator, airBoost);
        this.liveParams.filters.push(fundAttenuator); 
    }

    // 3. JIVARI 
    let filterNode: BiquadFilterNode | null = null;
    if (opts.jivari) {
        const jivari = ctx.createBiquadFilter();
        jivari.type = 'lowpass';
        jivari.Q.value = params.jivariQ;
        
        if (!opts.envelope) {
            const lfo = ctx.createOscillator();
            lfo.frequency.value = 0.2; 
            const lfoGain = ctx.createGain();
            lfoGain.gain.value = freq * (params.jivariSweep / 4); 
            lfo.connect(lfoGain);
            lfoGain.connect(jivari.frequency);
            jivari.frequency.value = freq * 8; 
            lfo.start(t);
            this.activeNodes.push(lfo, lfoGain);
        } else {
            jivari.frequency.value = freq * 30; 
        }
        currentOut.connect(jivari);
        currentOut = jivari;
        filterNode = jivari;
        this.activeNodes.push(jivari);
        this.liveParams.filters.push(jivari); 
    }

    // 4. ENVELOPE
    const ampEnv = ctx.createGain();
    if (opts.envelope) {
        ampEnv.gain.setValueAtTime(0, t);
        ampEnv.gain.linearRampToValueAtTime(1, t + 0.05);
        ampEnv.gain.exponentialRampToValueAtTime(0.001, t + duration);

        if (filterNode) {
            filterNode.frequency.setValueAtTime(freq * params.jivariSweep, t);
            filterNode.frequency.exponentialRampToValueAtTime(freq * 2, t + duration * 0.9);
            const shimmer = ctx.createOscillator();
            shimmer.frequency.value = 60; 
            const shimGain = ctx.createGain();
            shimGain.gain.value = 100; 
            shimmer.connect(shimGain);
            shimGain.connect(filterNode.frequency);
            shimmer.start(t);
            shimmer.stop(t + duration);
            this.activeNodes.push(shimmer, shimGain);
        }
    } else {
        ampEnv.gain.setValueAtTime(0, t);
        ampEnv.gain.linearRampToValueAtTime(1, t + 0.1);
    }
    
    currentOut.connect(ampEnv);
    currentOut = ampEnv;
    this.activeNodes.push(ampEnv);

    // 5. BODY
    if (opts.body) {
        const mix = ctx.createGain();
        const f1 = ctx.createBiquadFilter();
        f1.type = 'peaking'; f1.frequency.value = 320; f1.Q.value = 1.5; f1.gain.value = 12;
        const f2 = ctx.createBiquadFilter();
        f2.type = 'peaking'; f2.frequency.value = 2400; f2.Q.value = 1.0; f2.gain.value = 6;
        const dry = ctx.createGain();
        const wet = ctx.createGain();
        dry.gain.value = 1 - (params.bodyMix * 0.4); 
        wet.gain.value = params.bodyMix;
        currentOut.connect(dry); currentOut.connect(f1); f1.connect(f2); f2.connect(wet);
        const sum = ctx.createGain(); dry.connect(sum); wet.connect(sum);
        currentOut = sum;
        this.activeNodes.push(mix, f1, f2, dry, wet, sum);
    }

    // 6. REVERB
    if (opts.reverb && this.reverbBuffer) {
        const convo = ctx.createConvolver();
        convo.buffer = this.reverbBuffer;
        const wet = ctx.createGain();
        wet.gain.value = 0.35;
        const dry = ctx.createGain();
        dry.gain.value = 1.0;
        currentOut.connect(convo); convo.connect(wet); currentOut.connect(dry);
        wet.connect(this.masterGain!); dry.connect(this.masterGain!);
        this.activeNodes.push(convo, wet, dry);
    } else {
        currentOut.connect(this.masterGain!);
    }
    
    this.activeNodes.push(...oscs, sourceGain);
  }
}

export const audioEngine = new AudioEngine();
