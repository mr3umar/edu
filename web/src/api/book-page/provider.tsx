import { useEffect, useMemo, useState } from 'react';
import type { AnalyzePageOutput } from '../../domain';
import { onLaserZonesUpdated, onTeacherWritingsUpdated, setCurrentPageNumber, type WriteOnTextbookData } from '../books';
import { PageContext } from './context';
import { getPageAnalysis } from '../rest/services/books';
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

// The same words, in any order.
function sameIds(a: string[], b: string[]) {
  if (a.length !== b.length) return false
  const set = new Set(a)
  return b.every(id => set.has(id))
}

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
  // The words the tutor is pointing at (from the audio's wordsIds). Their
  // boxes come from the page's analysis, worked out below whenever either
  // changes: the analysis loads after the page becomes active, so a handler
  // that looked the words up itself would only ever see it missing.
  const [laserWordIds, setLaserWordIds] = useState<string[]>([]);
  // The spotlight: the part being discussed (the audio's partId), lit up as a
  // whole, drawn as the laser's marks are.
  const [spotlightPartId, setSpotlightPartId] = useState<string | undefined>();
  const [teacherWritings, setTeacherWritings] = useState<WriteOnTextbookData[]>([]);
  const [boardContent, setBoardContent] = useState<string | undefined>();
  // const [pageParts, setPageParts] = useState<PageParts[]>([]);
  const [pageAnalysis, setPageAnalysis] = useState<PageAnalysis | undefined>(undefined);

  const laserZones = useMemo<LaserZone[]>(() => {
    if (!pageAnalysis || laserWordIds.length === 0) return []
    // Mostly words, but it can point at a part of the page too (a question, a
    // picture...), by the part's id.
    const words = pageAnalysis.words
      .filter(word => laserWordIds.includes(word.id) && word.x != null && word.y != null)
      .map(word => ({ x: word.x!, y: word.y!, width: word.width, height: word.height }))
    const parts = pageAnalysis.parts
      .filter(part => part.coordinates && laserWordIds.includes(part.id))
      .map(part => ({ ...part.coordinates }))
    return [...words, ...parts]
  }, [pageAnalysis, laserWordIds]);
  // The part's box; failing that (no box, or not among the parts), the box
  // around its words (each word says which part it's in).
  const spotlightZones = useMemo<LaserZone[]>(() => {
    if (!spotlightPartId || !pageAnalysis) return []
    const part = pageAnalysis.parts.find(part => String(part.id) === spotlightPartId)
    if (part?.coordinates) return [{ ...part.coordinates }]
    const words = pageAnalysis.words.filter(word => String(word.partId) === spotlightPartId && word.x != null && word.y != null)
    if (words.length === 0) {
      console.warn(`[page ${pageNumber}] part ${spotlightPartId} isn't on this page's analysis; no spotlight`)
      return []
    }
    const left = Math.min(...words.map(word => word.x!))
    const top = Math.min(...words.map(word => word.y!))
    const right = Math.max(...words.map(word => word.x! + word.width))
    const bottom = Math.max(...words.map(word => word.y! + word.height))
    return [{ x: left, y: top, width: right - left, height: bottom - top }]
  }, [pageAnalysis, spotlightPartId, pageNumber]);



  // The current page tells the panel how many versions its parts have (for
  // its versions button); none until its analysis is in, nor once it closes.
  useEffect(() => {
    if (!isActive) return;
    const parts = pageAnalysis?.parts ?? [];
    setPageVersionCount(Math.max(0, ...parts.map(part => part.versions?.length ?? 0)));
    return () => setPageVersionCount(0);
  }, [isActive, pageAnalysis]);

  useEffect(() => {
    load();

    // setLazerZones([{
    //   x: 10,
    //   y: 20,
    //   width: 40,
    //   height:5
    // }])
  }, []);

  useEffect(() => {
    if(isActive){
      void setCurrentPageNumber(pageNumber)

      onLaserZonesUpdated(pageNumber, (data) => {
        // Each audio chunk of a stream repeats its words; pointing at the same
        // ones again changes nothing (a new list would replay the laser).
        const next = data.wordsIds
        if (next) setLaserWordIds(current => sameIds(current, next) ? current : next)
        if (data.spotlight !== undefined) {
          setSpotlightPartId(data.spotlight ?? undefined)
        }
      })
      onTeacherWritingsUpdated(pageNumber, (writings) => {
        console.log(`teaching writing updated`)
        // setTeacherWritings([...writings])
        // updated to just show the last drawing:
        setTeacherWritings([writings[writings.length-1]])
      })
      // onBoardContentUpdated(pageNumber, (content) => {
      //   console.log(`board content`)
      //   setBoardContent(content)
      //   setIsBoardOpen(true)
      // })

      if (!analysisTaskUid) return

      getPageAnalysis({
        uid: pageUid,
        // The parts' versions, rendered images and source crops, for the
        // page tools (development only).
        ...(import.meta.env.DEV ? { include: ['versions', 'rendered', 'crop'] } : {}),
      }, {})
      .then(res => {
        // Errors come back as { error }, not exceptions. NotFound: the page
        // hasn't been analysed (yet), so it just shows without laser zones.
        // The analysis is the page's 'analyze-page' task; its parts and words
        // are the task's output, there only once it has completed.
        const task = res.data?.task
        if (res.error || !task) {
          if (res.error && res.error.code !== 'NotFound') {
            console.warn(`[page ${pageNumber}] couldn't load its analysis:`, res.error.code, res.error.description)
          }
          return
        }
        if (task.status !== 'completed' || !task.output) return
        setPageAnalysis(task.output)
      })
      .catch(err => {
        console.error(err)
      })
    }
  }, [isActive, pageUid, analysisTaskUid, analysisRevision]);


  async function load() {

    // if(isActive) {

    //   onLaserZonesUpdated(pageNumber, (zones) => {
    //     setLazerZones(zones)
    //     setTimeout(() => {
    //       setLazerZones([])
    //     }, 500 * zones.length + 3000)
    //   })
    // }
    // setLoading(true);

    try {
      // const page = await getPage(pageNumber)
    } finally {
      // setLoading(false);
    }
  }



  // setTimeout(() => {
  //   setLazerZones([...laserZones, {x: laserZones.length+1, y: 5}])
  // }, 1000)


  return (
    <PageContext.Provider
      value={{
        laserZones,
        spotlightZones,
        teacherWritings,
        boardContent,
        pageAnalysis
      }}
    >
      {children}
    </PageContext.Provider>
  );
}