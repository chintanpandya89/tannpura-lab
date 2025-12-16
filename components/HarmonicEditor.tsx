
import React, { useRef, useState } from 'react';

interface HarmonicEditorProps {
  gains: number[];
  onChange: (newGains: number[]) => void;
}

const HarmonicEditor: React.FC<HarmonicEditorProps> = ({ gains, onChange }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const handlePointer = (e: React.PointerEvent) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Width per bar
    const barWidth = rect.width / gains.length;
    // Determine which harmonic index we are hovering/touching
    const index = Math.min(gains.length - 1, Math.max(0, Math.floor(x / barWidth)));
    
    // Calculate new gain value based on height (inverted Y)
    // 0 = bottom, 1 = top
    const val = Math.max(0, Math.min(1, 1 - (y / rect.height)));

    if (e.type === 'pointerdown') {
      setIsDragging(true);
      setActiveIndex(index);
      updateGains(index, val);
      svgRef.current.setPointerCapture(e.pointerId);
    } else if (e.type === 'pointermove' && isDragging) {
      updateGains(index, val);
    } else if (e.type === 'pointerup') {
      setIsDragging(false);
      setActiveIndex(null);
      svgRef.current.releasePointerCapture(e.pointerId);
    }
  };

  const updateGains = (centerIndex: number, targetVal: number) => {
    const newGains = [...gains];
    const currentVal = newGains[centerIndex];
    const delta = targetVal - currentVal;
    
    // Elastic string physics: Neighbors move with gaussian falloff
    const sigma = 2.5; // Width of effect (pulls ~5 neighbors on each side)
    
    for (let i = 0; i < newGains.length; i++) {
       const dist = Math.abs(i - centerIndex);
       const influence = Math.exp(-(dist * dist) / (2 * sigma * sigma));
       // If dragging index 0 (Fundamental), we allow full range. 
       // Often fundamental is low in Tanpura, but let user decide.
       newGains[i] = Math.max(0, Math.min(1, newGains[i] + delta * influence));
    }
    
    onChange(newGains);
  };

  return (
    <div className="w-full h-48 bg-stone-900 rounded border border-stone-700 relative select-none touch-none overflow-hidden shadow-inner">
       <svg 
         ref={svgRef}
         className="w-full h-full cursor-crosshair"
         onPointerDown={handlePointer}
         onPointerMove={handlePointer}
         onPointerUp={handlePointer}
         viewBox="0 0 100 100"
         preserveAspectRatio="none"
       >
         {/* Grid lines */}
         <line x1="0" y1="25" x2="100" y2="25" stroke="#44403c" strokeWidth="0.5" strokeDasharray="2 2" />
         <line x1="0" y1="50" x2="100" y2="50" stroke="#44403c" strokeWidth="0.5" strokeDasharray="2 2" />
         <line x1="0" y1="75" x2="100" y2="75" stroke="#44403c" strokeWidth="0.5" strokeDasharray="2 2" />

         {/* Bars */}
         {gains.map((g, i) => {
            const barW = 100 / gains.length;
            const x = i * barW;
            const h = g * 100;
            const isFundamental = i === 0;
            
            return (
              <rect 
                key={i}
                x={x + 0.1} // small gap
                y={100 - h}
                width={barW - 0.2}
                height={h}
                fill={isFundamental ? '#f59e0b' : (activeIndex === i ? '#ea580c' : '#c2410c')}
                opacity={0.5 + g * 0.5}
              />
            );
         })}
         
         {/* String Line (The "Elastic" visual) */}
         <polyline
            points={gains.map((g, i) => {
                const x = (i / gains.length) * 100 + (100/gains.length)/2; // center of bar
                const y = 100 - (g * 100);
                return `${x},${y}`;
            }).join(' ')}
            fill="none"
            stroke="#fdba74"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            className="pointer-events-none drop-shadow-lg"
         />
       </svg>
       
       <div className="absolute top-2 right-2 text-[10px] text-stone-400 font-mono pointer-events-none bg-black/50 px-2 py-1 rounded">
          Drag to sculpt spectrum
       </div>
       <div className="absolute bottom-2 left-2 text-[10px] text-orange-500 font-bold pointer-events-none">
          f0
       </div>
    </div>
  );
};
export default HarmonicEditor;
