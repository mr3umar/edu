// The N islands' pictures on the phone (core lib/sailorNVoyage names them; external/art-requests/11-plan-n), as bundled
// assets: core's N_ISLE_PATH is the web's public path, so the phone maps each name to its require.
import type { NIsleName } from '@edu-ai/core/lib/sailorNVoyage';

export const N_ISLE_ASSETS: Record<NIsleName, number> = {
  oasis: require('../../../../assets/sailor-v2/n/isles/oasis.png'),
  forest: require('../../../../assets/sailor-v2/n/isles/forest.png'),
  desert: require('../../../../assets/sailor-v2/n/isles/desert.png'),
  snow: require('../../../../assets/sailor-v2/n/isles/snow.png'),
  volcano: require('../../../../assets/sailor-v2/n/isles/volcano.png'),
  finish: require('../../../../assets/sailor-v2/n/isles/finish.png'),
};
