import { Children, isValidElement, type ReactNode } from 'react';
import { View } from 'react-native';
import { rows } from '../../lib/layout';

// Tiles in rows of `columns`, each an equal share, the last row's gaps kept
// (a tablet's 2–4 across, design-system.md, Breakpoints); one column: a
// plain stack.
export function TileGrid({ columns, gap, children }: { columns: number; gap: number; children: ReactNode }) {
  const tiles = Children.toArray(children);
  if (columns <= 1) return <View style={{ gap }}>{tiles}</View>;
  return (
    <View style={{ gap }}>
      {rows(tiles, columns).map((row, r) => (
        <View key={r} className="flex-row" style={{ gap }}>
          {row.map((tile, i) => (
            <View key={isValidElement(tile) && tile.key != null ? tile.key : i} className="flex-1">
              {tile}
            </View>
          ))}
          {Array.from({ length: columns - row.length }, (_, i) => (
            <View key={`gap${i}`} className="flex-1" />
          ))}
        </View>
      ))}
    </View>
  );
}
