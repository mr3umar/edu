
import { createContext } from 'react';

type PageContextType = {
  laserZones: LaserZone[];
  // The spotlight: the part being discussed (from the audio's partId), lit
  // up as a whole, drawn as the laser's marks are.
  spotlightZones: LaserZone[];
  teacherWritings: WriteOnTextbookData[];
  boardContent?: string
  pageAnalysis?: PageAnalysis
};

export const PageContext =
  createContext<PageContextType | null>(null);

import type { LaserZone, PageAnalysis } from './provider';
import type { WriteOnTextbookData } from '../books';

