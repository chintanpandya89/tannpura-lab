import React from 'react';
import { NOTE_KEYS } from '../constants';

interface ControlsProps {
  selectedNote: string;
  onSelectNote: (note: string) => void;
}

const Controls: React.FC<ControlsProps> = ({ selectedNote, onSelectNote }) => {
  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-stone-200 mb-8">
      <h2 className="text-lg font-semibold text-stone-800 mb-4 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12h5l2 5 4-10 4 8 5-4"/></svg>
        Base Frequency (Sa)
      </h2>
      <div className="flex flex-wrap gap-2">
        {NOTE_KEYS.map((note) => (
          <button
            key={note}
            onClick={() => onSelectNote(note)}
            className={`
              px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
              ${selectedNote === note 
                ? 'bg-orange-600 text-white shadow-md scale-105' 
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200 hover:text-stone-900'}
            `}
          >
            {note}
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-stone-500">
        All sound synthesis is calculated in real-time based on this fundamental pitch.
      </p>
    </div>
  );
};

export default Controls;