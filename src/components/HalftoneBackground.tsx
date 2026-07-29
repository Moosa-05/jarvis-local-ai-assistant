import React from 'react';
import { useJarvis } from '../context/JarvisContext';

export const HalftoneBackground: React.FC = () => {
  const { settings } = useJarvis();

  if (!settings.halftoneBackground) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-0 opacity-20">
      <div className="absolute inset-0 bg-halftone" />
      <div className="absolute inset-0 bg-grid-pattern opacity-25" />
    </div>
  );
};
