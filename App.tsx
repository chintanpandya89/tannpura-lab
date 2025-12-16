
import React, { useState, useEffect } from 'react';
import Controls from './components/Controls';
import StepCard from './components/StepCard';
import { NOTES, STEPS, DEFAULT_PARAMS } from './constants';
import { SynthParams } from './types';
import { audioEngine } from './services/audioEngine';
import { Music, Waves } from 'lucide-react';

const App: React.FC = () => {
  const [selectedNote, setSelectedNote] = useState<string>('C#');
  const [activeStepId, setActiveStepId] = useState<string | null>(null);
  
  // Initialize params with current frequency
  const [params, setParams] = useState<SynthParams>(() => ({
    ...DEFAULT_PARAMS,
    baseFreq: NOTES['C#']
  }));

  // Update base freq when note changes
  useEffect(() => {
    setParams(prev => ({ ...prev, baseFreq: NOTES[selectedNote] }));
  }, [selectedNote]);

  const handleToggleStep = (stepId: string) => {
    if (activeStepId === stepId) {
      audioEngine.stopAll();
      setActiveStepId(null);
    } else {
      setActiveStepId(stepId);
      // Play immediately with current params
      playStep(stepId, { ...params, baseFreq: NOTES[selectedNote] });
    }
  };

  const playStep = (stepId: string, currentParams: SynthParams) => {
      switch (stepId) {
        case 'sine': audioEngine.playSine(currentParams); break;
        case 'harmonics': audioEngine.playHarmonics(currentParams); break;
        case 'band': audioEngine.playBand(currentParams); break;
        case 'spectral': audioEngine.playSpectral(currentParams); break; // New Step
        case 'jivari': audioEngine.playJivari(currentParams); break;
        case 'damping': audioEngine.playDamping(currentParams); break;
        case 'resonance': audioEngine.playResonance(currentParams); break;
        case 'drone': audioEngine.playFullDrone(currentParams); break;
      }
  };

  // Handle live parameter changes
  const handleParamChange = (key: keyof SynthParams, value: any) => {
    const newParams = { ...params, [key]: value };
    setParams(newParams);
    
    // If playing, update live params in engine
    if (activeStepId) {
      if (key === 'harmonicGains') {
        // Special efficient update for spectral sculpting
        audioEngine.updateHarmonics(value);
      } else {
        audioEngine.updateLiveParams(newParams);
      }
    }
  };

  return (
    <div className="min-h-screen pb-20 bg-stone-50/50">
      <header className="bg-white border-b border-stone-200 sticky top-0 z-50 shadow-sm backdrop-blur-md bg-white/90">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-orange-100 p-2 rounded-lg">
              <Music className="text-orange-600" size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-stone-900 tracking-tight">Tanpura Lab</h1>
              <p className="text-xs text-stone-500 font-medium">Deconstructing the Drone</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
             <div className="hidden sm:flex flex-col items-end">
                 <span className="text-[10px] text-stone-400 uppercase font-bold tracking-wider">Current Tuning</span>
                 <span className="text-xs font-mono text-stone-600 bg-stone-100 px-2 py-0.5 rounded border border-stone-200">
                    {selectedNote} ({params.baseFreq.toFixed(1)} Hz)
                 </span>
             </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="bg-gradient-to-br from-stone-800 to-stone-950 rounded-2xl p-8 mb-10 text-white relative overflow-hidden shadow-2xl ring-1 ring-white/10">
           <div className="absolute top-0 right-0 p-12 opacity-5 mix-blend-overlay">
              <Waves size={300} strokeWidth={1} />
           </div>
           <div className="relative z-10 max-w-2xl">
             <h2 className="text-3xl font-bold mb-4 tracking-tight">Physics of the Tanpura</h2>
             <p className="text-stone-300 leading-relaxed mb-6 font-light">
               This interactive lab deconstructs the Indian Tanpura into its atomic components.
               Follow the steps below to hear how a simple mathematical wave is sculpted into a complex, organic drone.
             </p>
             <div className="inline-flex items-center gap-2 text-orange-300 text-sm font-medium bg-orange-950/30 px-3 py-1.5 rounded-full border border-orange-500/20">
                <span>Select a root note below to begin</span>
             </div>
           </div>
        </div>

        <Controls 
          selectedNote={selectedNote} 
          onSelectNote={setSelectedNote} 
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {STEPS.map((step) => (
            <StepCard
              key={step.id}
              step={step}
              isActive={activeStepId === step.id}
              onToggle={() => handleToggleStep(step.id)}
              baseFreq={params.baseFreq}
              params={params}
              onParamChange={handleParamChange}
            />
          ))}
        </div>
      </main>

      <footer className="text-center py-12 text-stone-400 text-sm border-t border-stone-200 mt-12 bg-white">
        <p>Built with React & Web Audio API. No external sound libraries.</p>
      </footer>
    </div>
  );
};

export default App;
