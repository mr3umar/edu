import { useEffect, useMemo, useState } from 'react';
import type { AnalyzePageOutput } from '../domain';
import { onLaserZonesUpdated, onTeacherWritingsUpdated, setCurrentPageNumber, type WriteOnTextbookData } from '../api/books';
import { getPageAnalysis } from '../api/rest/services/books';
import type { Box } from '../lib/laserMarks';
import { laserZonesFor, sameIds, spotlightZonesFor } from '../lib/pageZones';

// What the companion points at and writes on a page, for every platform
// (moved from the web's PageProvider, where it was tested): while the page
// is the open one, it takes the laser and the spotlight (by the page's
// number) and what the companion writes on it, and loads the page's
// analysis (only once it has been analysed: its `analysisTaskUid`; again
// when it's redone) to place them. The words pointed at and the part in the
// spotlight become boxes in the page's own units whenever either changes:
// the analysis loads after the page becomes active, so looking the words up
// as they come would only ever find it missing.

export function usePageCompanion({ pageNumber, pageUid, analysisTaskUid, analysisRevision = 0, isActive, include }: {
  pageNumber: string;
  pageUid: string;
  // Its analysis task, none until it's been analysed (nothing to fetch).
  analysisTaskUid: string | undefined;
  // Changes when the analysis has been redone, to fetch it again.
  analysisRevision?: number;
  isActive: boolean;
  // More of the analysis (the web's page tools, in development).
  include?: ('versions' | 'rendered' | 'crop')[];
}): { laserZones: Box[]; spotlightZones: Box[]; teacherWritings: WriteOnTextbookData[]; pageAnalysis: AnalyzePageOutput | undefined } {
  const [laserWordIds, setLaserWordIds] = useState<string[]>([]);
  const [spotlightPartId, setSpotlightPartId] = useState<string | undefined>();
  const [teacherWritings, setTeacherWritings] = useState<WriteOnTextbookData[]>([]);
  // The analysis, with what it was loaded for: a page analysed again has a
  // new task (or revision), and the old one doesn't count meanwhile.
  const [loaded, setLoaded] = useState<{ key: string; output: AnalyzePageOutput }>();
  const loadKey = `${analysisTaskUid ?? ''}#${analysisRevision}`;
  const pageAnalysis = loaded?.key === loadKey ? loaded.output : undefined;

  // Mostly words, but it can point at a part of the page too, by its id.
  const laserZones = useMemo(() => laserZonesFor(pageAnalysis, laserWordIds), [pageAnalysis, laserWordIds]);
  // The part's box; failing that (no box, or not among the parts), the box
  // around its words (each word says which part it's in).
  const spotlightZones = useMemo(
    () => spotlightZonesFor(pageAnalysis, spotlightPartId, () => console.warn(`[page ${pageNumber}] part ${spotlightPartId} isn't on this page's analysis; no spotlight`)),
    [pageAnalysis, spotlightPartId, pageNumber],
  );

  useEffect(() => {
    if (!isActive) return;
    void setCurrentPageNumber(pageNumber);
    onLaserZonesUpdated(pageNumber, data => {
      // Each audio chunk of a stream repeats its words; pointing at the same
      // ones again changes nothing (a new list would replay the laser).
      const next = data.wordsIds;
      if (next) setLaserWordIds(current => (sameIds(current, next) ? current : next));
      if (data.spotlight !== undefined) setSpotlightPartId(data.spotlight ?? undefined);
    });
    // Just the last thing written shows.
    onTeacherWritingsUpdated(pageNumber, writings => setTeacherWritings(writings.length ? [writings[writings.length - 1]] : []));
  }, [isActive, pageNumber]);

  useEffect(() => {
    if (!isActive || !analysisTaskUid || loaded?.key === loadKey) return;
    let cancelled = false;
    getPageAnalysis({ uid: pageUid, ...(include ? { include } : {}) }, {})
      .then(res => {
        if (cancelled) return;
        // Errors come back as { error }, not exceptions. NotFound: the page
        // hasn't been analysed (yet), so it just shows without them. The
        // analysis is the page's 'analyze-page' task's output, there only
        // once it has completed.
        const task = res.data?.task;
        if (res.error || !task) {
          if (res.error && res.error.code !== 'NotFound') {
            console.warn(`[page ${pageNumber}] couldn't load its analysis:`, res.error.code, res.error.description);
          }
          return;
        }
        if (task.status !== 'completed' || !task.output) return;
        setLoaded({ key: loadKey, output: task.output as AnalyzePageOutput });
      })
      .catch(err => console.warn(`[page ${pageNumber}] analysis`, err));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, pageUid, analysisTaskUid, loadKey]);

  return { laserZones, spotlightZones, teacherWritings, pageAnalysis };
}
