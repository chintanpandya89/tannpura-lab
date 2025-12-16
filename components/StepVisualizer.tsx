import React, { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area
} from 'recharts';
import { COLORS } from '../constants';

interface StepVisualizerProps {
  stepId: string;
  baseFreq: number;
}

const StepVisualizer: React.FC<StepVisualizerProps> = ({ stepId, baseFreq }) => {
  
  // Waveform Generators
  const sineData = useMemo(() => Array.from({length: 50}, (_, i) => ({ t: i, v: Math.sin(i*0.5) })), []);
  
  const sawData = useMemo(() => Array.from({length: 50}, (_, i) => {
      // Add harmonics
      let v = 0;
      for(let h=1; h<=10; h++) v += (1/h) * Math.sin(i*0.5*h);
      return { t: i, v: v * 0.5 };
  }), []);

  const bandData = useMemo(() => Array.from({length: 100}, (_, i) => {
      // Beating pattern
      const t = i * 0.2;
      return { t: i, v: Math.sin(t) + Math.sin(t*1.1) };
  }), []);

  // Filtered Data (Weak Fundamental)
  const filteredData = useMemo(() => {
     return Array.from({length: 20}, (_, i) => {
         const harmonic = i + 1;
         // Simulate Highpass: Fundamental (1) is low, Harmonics (2,3,4) are high
         let amp = 1/harmonic; // Normal decay
         if (harmonic === 1) amp *= 0.2; // Weak fundamental
         if (harmonic > 1 && harmonic < 8) amp *= 1.5; // Strong overtones
         return { h: `${harmonic}f`, amp };
     });
  }, []);

  const jivariData = useMemo(() => Array.from({length: 100}, (_, i) => {
      // Filter sweep simulation
      // Cutoff moving down
      return { t: i, cutoff: 100 - (i % 50)*2, res: 50 };
  }), []);

  const envelopeData = useMemo(() => Array.from({length: 100}, (_, i) => {
      const amp = i < 5 ? i/5 : Math.exp(-(i-5)/25);
      // Formant tracks amp but stays higher longer
      const filter = amp * 0.6 + 0.3; 
      return { t: i, amp, filter };
  }), []);

  const resonanceData = useMemo(() => [
      { freq: 'Low (Hum)', gain: 20 }, { freq: 'Mid (Wood)', gain: 40 }, { freq: 'High (Zing)', gain: 30 }
  ], []);

  // Renderer
  if (stepId === 'sine') {
    return (
      <div className="h-40 w-full relative">
        <p className="absolute top-0 right-0 text-[10px] text-stone-400">Pure Tone</p>
        <ResponsiveContainer>
          <LineChart data={sineData}>
            <Line type="monotone" dataKey="v" stroke={COLORS.primary} strokeWidth={3} dot={false} />
            <YAxis hide domain={[-1.5, 1.5]} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (stepId === 'harmonics') {
    return (
      <div className="h-40 w-full relative">
        <p className="absolute top-0 right-0 text-[10px] text-stone-400">Rich Spectrum (up to 5kHz)</p>
        <ResponsiveContainer>
          <LineChart data={sawData}>
            <Line type="linear" dataKey="v" stroke={COLORS.accent} strokeWidth={2} dot={false} />
            <YAxis hide domain={[-2, 2]} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (stepId === 'band') {
    return (
      <div className="h-40 w-full relative">
        <p className="absolute top-0 right-0 text-[10px] text-stone-400">Interference Beating</p>
        <ResponsiveContainer>
          <LineChart data={bandData}>
            <Line type="monotone" dataKey="v" stroke={COLORS.secondary} strokeWidth={2} dot={false} />
            <YAxis hide />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (stepId === 'filtering') {
    return (
      <div className="h-40 w-full relative">
        <p className="absolute top-0 right-0 text-[10px] text-stone-400">Weak f0, Strong Overtones</p>
        <ResponsiveContainer>
            <BarChart data={filteredData}>
                <Bar dataKey="amp" fill={COLORS.primary} radius={[2, 2, 0, 0]} />
                <XAxis dataKey="h" tick={{fontSize: 8}} interval={0} />
                <YAxis hide />
            </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (stepId === 'jivari') {
    return (
      <div className="h-40 w-full relative">
        <p className="absolute top-0 right-0 text-[10px] text-stone-400">Spectral Cascade</p>
        <ResponsiveContainer>
          <AreaChart data={jivariData}>
            <Area type="monotone" dataKey="cutoff" stroke={COLORS.primary} fill={COLORS.primary} fillOpacity={0.2} name="Resonant Peak" />
            <YAxis hide />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (stepId === 'damping') {
    return (
      <div className="h-40 w-full relative">
        <p className="absolute top-0 right-0 text-[10px] text-stone-400">Time-Dependent Formants</p>
        <ResponsiveContainer>
          <AreaChart data={envelopeData}>
            <Area type="monotone" dataKey="amp" stroke={COLORS.primary} fill={COLORS.primary} fillOpacity={0.5} name="Amplitude" />
            <Area type="monotone" dataKey="filter" stroke={COLORS.accent} fill="none" strokeDasharray="3 3" strokeWidth={2} name="Formant Freq" />
            <YAxis hide />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (stepId === 'resonance' || stepId === 'reverb') {
    return (
      <div className="h-40 w-full relative">
        <p className="absolute top-0 right-0 text-[10px] text-stone-400">Body Formants</p>
        <ResponsiveContainer>
            <BarChart data={resonanceData}>
                <Bar dataKey="gain" fill={COLORS.secondary} />
                <YAxis hide />
                <XAxis dataKey="freq" tick={{fontSize: 10}} />
            </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="h-40 w-full flex items-center justify-center space-x-4">
       {[1,2,3,4].map(i => (
           <div key={i} className="w-2 h-24 bg-stone-200 rounded overflow-hidden relative">
               <div className="absolute w-full bottom-0 bg-orange-600 animate-pulse" style={{height: '100%', animationDelay: `${i*1.5}s`}} />
           </div>
       ))}
    </div>
  );
};

export default StepVisualizer;