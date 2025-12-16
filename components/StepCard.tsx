
import React from 'react';
import { Play, Square, Settings2 } from 'lucide-react';
import StepVisualizer from './StepVisualizer';
import HarmonicEditor from './HarmonicEditor';
import { StepDef, SynthParams } from '../types';

interface StepCardProps {
  step: StepDef;
  isActive: boolean;
  onToggle: () => void;
  baseFreq: number;
  params: SynthParams;
  onParamChange: (key: keyof SynthParams, value: any) => void;
}

const StepCard: React.FC<StepCardProps> = ({ 
  step, 
  isActive, 
  onToggle, 
  baseFreq,
  params,
  onParamChange
}) => {
  const isSpectral = step.id === 'spectral';

  return (
    <div 
      className={`
        relative overflow-hidden rounded-xl border transition-all duration-300
        ${isActive 
          ? 'bg-white border-orange-500 shadow-xl ring-1 ring-orange-200 scale-[1.01]' 
          : 'bg-stone-50 border-stone-200 hover:border-orange-300'}
      `}
    >
      <div className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1 pr-4">
            <h3 className={`text-lg font-bold flex items-center gap-2 ${isActive ? 'text-orange-800' : 'text-stone-700'}`}>
              <span className="bg-stone-100 text-stone-500 w-6 h-6 rounded flex items-center justify-center text-xs font-mono border border-stone-200">
                {step.id === 'drone' ? '∞' : step.id === 'spectral' ? '4' : step.title[0]}
              </span>
              {step.title.split('.')[1] || step.title}
            </h3>
            <p className="text-stone-600 text-sm mt-2 leading-relaxed">
              {step.description}
            </p>
          </div>
          <button
            onClick={onToggle}
            className={`
              flex-shrink-0 flex items-center justify-center w-12 h-12 rounded-full transition-all duration-200 shadow-sm
              ${isActive 
                ? 'bg-orange-600 text-white hover:bg-orange-700 hover:scale-110 active:scale-95' 
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100 hover:border-orange-300'}
            `}
            aria-label={isActive ? "Stop" : "Play"}
          >
            {isActive ? <Square size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
          </button>
        </div>

        {/* Visualizer / Editor Area */}
        <div className="mt-4 rounded-lg bg-stone-100/50 border border-stone-100 p-4 transition-all duration-500">
           {isSpectral ? (
             <HarmonicEditor 
               gains={params.harmonicGains} 
               onChange={(gains) => onParamChange('harmonicGains', gains)} 
             />
           ) : (
             <StepVisualizer stepId={step.id} baseFreq={baseFreq} />
           )}
        </div>

        {/* Controls Section - Always Visible */}
        {step.controls.length > 0 && (
          <div className="mt-6 pt-4 border-t border-stone-100 bg-orange-50/50 -mx-6 px-6 pb-2">
             <div className="flex items-center gap-2 mb-3 text-xs font-bold text-orange-800 uppercase tracking-wider">
                <Settings2 size={12} />
                <span>Tinker Sound</span>
             </div>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
               {step.controls.map(ctrl => (
                 <div key={ctrl.id} className="bg-white p-3 rounded border border-stone-200 shadow-sm">
                    <div className="flex justify-between items-center mb-2">
                       <label className="text-xs font-medium text-stone-600">{ctrl.label}</label>
                       <span className="text-xs font-mono text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded">
                         {params[ctrl.id as keyof SynthParams] as number} {ctrl.unit}
                       </span>
                    </div>
                    <input 
                      type="range" 
                      min={ctrl.min} 
                      max={ctrl.max} 
                      step={ctrl.step}
                      value={params[ctrl.id as keyof SynthParams] as number}
                      onChange={(e) => onParamChange(ctrl.id, parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-orange-600"
                    />
                 </div>
               ))}
             </div>
          </div>
        )}
      </div>
      
      {isActive && (
        <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-orange-400 to-amber-600" />
      )}
    </div>
  );
};

export default StepCard;
