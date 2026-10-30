import { useEffect } from 'react';
import type { AnalyzePageOutput } from '@edu-ai/core/domain';
import { usePageCompanion } from '@edu-ai/core/hooks/usePageCompanion';
import { PageContext } from './context';
import { setPageVersionCount } from '../../lib/partsOverlay';

// The page's parts and words, the output of its 'analyze-page' task.
export type PageAnalysis = AnalyzePageOutput

// A part, with its text's direction (none in older analyses: the book's),
// and, when asked for (see `include`): other versions of its text, each with
// its key; `rendered`, the part (or the version) rendered as an image,
// base64, to compare with the print; `crop`, the part's source cut from the
// page's image, base64 (the part's only). As a version shows it (see
// partVersion), `versionKey` says which.
type Part = AnalyzePageOutput['parts'][number];
export type PartVersion = NonNullable<Part['versions']>[number];
export type VersionedPart = Omit<Part, 'dir'> & { dir?: Part['dir']; versionKey?: string };

export type LaserZone = {x: number; y: number; width: number; height: number}
export type PageParts = {id: string; type: string; coordinates: {
  "min_x": number,
  "min_y": number,
  "max_x": number,
  "max_y": number
}}


// What the tutor points at and writes on the page (core's usePageCompanion,
// shared with the mobile app), for the page's laser, spotlight and writing.
export function PageProvider({
  pageNumber,
  pageUid,
  analysisTaskUid,
  analysisRevision,
  isActive,
  children,
}: {
  pageNumber: string,
  // The page's uid, which its analysis is looked up by.
  pageUid: string,
  // Its analysis task, none until it's been analysed: then there's no
  // analysis to fetch (getPageAnalysis isn't called).
  analysisTaskUid: string | undefined,
  // Changes when the page's analysis has been redone, to fetch it again.
  analysisRevision: number,
  isActive: boolean,
  children: React.ReactNode;
}) {
  const { laserZones, spotlightZones, teacherWritings, pageAnalysis } = usePageCompanion({
    pageNumber, pageUid, analysisTaskUid, analysisRevision, isActive,
    // The parts' versions, rendered images and source crops, for the page
    // tools (development only).
    include: import.meta.env.DEV ? ['versions', 'rendered', 'crop'] : undefined,
  });

  // The current page tells the panel how many versions its parts have (for
  // its versions button); none until its analysis is in, nor once it closes.
  useEffect(() => {
    if (!isActive) return;
    const parts = pageAnalysis?.parts ?? [];
    setPageVersionCount(Math.max(0, ...parts.map(part => part.versions?.length ?? 0)));
    return () => setPageVersionCount(0);
  }, [isActive, pageAnalysis]);

  return (
    <PageContext.Provider value={{ laserZones, spotlightZones, teacherWritings, pageAnalysis }}>
      {children}
    </PageContext.Provider>
  );
}
