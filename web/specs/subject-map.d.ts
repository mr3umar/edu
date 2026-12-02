// Proposed API for a subject's 3D knowledge map (docs/sailor-3d-island.md, Map config). Same pattern as
// packages/core/src/domain.d.ts: one service Def with Params / Data / ErrorCodes. Every request is POST
// /api/<serviceName> with body { "params": {...} }.
//
// Status: PROPOSED. The app draws a dummy map for every subject meanwhile (core's subjectMapConfig), and the Design
// lab's test form (web, development) makes any map by hand with exactly these options. The app's own type is
// MapSectionConfig in packages/core/src/lib/sailorMap3d/mapConfig.ts.

type DateTime = string;

// An island's shape: its outline, cliff, river and how many topics it has places for.
//   cove 6, crescent 4, teardrop 6, long 4 (more shapes and natures later).
type IslandKind = 'cove' | 'crescent' | 'teardrop' | 'long';

// An item's state on the map (its gem): learned, on the way, not started.
type GemFill = 'full' | 'half' | 'none';

type MapItem = {
    uid: string;                 // the knowledge item (its sheet opens on a tap)
    name: string;
    fill: GemFill;
    difficulty: 'basic' | 'intermediate' | 'advanced';   // its gem's colour (the item's own: KnowledgeItem.difficulty)
};

type MapTopic = {
    uid: string;                 // the topic (a tap glides the view in to it)
    place: number;               // 1… the island's topic places; a place no topic takes stays empty
    name: string;
    items: MapItem[];            // in the order the gems sit along the topic's path
};

type MapSection = {
    uid: string;                 // the section (unit) the island stands for
    name: string;                // its title over the island when the map is zoomed out
    kind: IslandKind;
    turn?: number;               // degrees, seen from above; 0 or left out: as drawn
    topics: MapTopic[];
    // Its place on the route is laid out by the app (left, right, left… going down), so not sent.
};

// --- getSubjectMap: one subject's map, its sections in route order -------------------
export interface GetSubjectMapDef {
    Params: {
        subjectKey: string;
        profileUid?: string;     // a child profile's map (the main account's otherwise)
    };
    Data: {
        subjectKey: string;
        sections: MapSection[];  // at most 8 for now
        updatedAt: DateTime;
    };
    ErrorCodes: 'NotFound';      // no map for this subject (yet)
}
