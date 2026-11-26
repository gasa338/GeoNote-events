/**
 * **Pictures for the JSON.** A JSON field like `"thumbnail": "demo/mala-polica"`
 * is looked up here. A field that starts with `https://` is loaded from the
 * internet instead (that is what the API will send).
 *
 * To add a picture: put it in `assets/demo/` and add one line below.
 *
 * @module features/discover/data/images
 * @category Feature: Discover
 */
import type { ImageSourcePropType } from 'react-native';

export const LOCAL_IMAGES: Record<string, ImageSourcePropType> = {
  'demo/atelje-interior': require('../../../../assets/demo/atelje-interior.jpg'),
  'demo/atelje-thumb': require('../../../../assets/demo/atelje-thumb.jpg'),
  'demo/atelje-workshop': require('../../../../assets/demo/atelje-workshop.jpg'),
  'demo/list-i-slovo': require('../../../../assets/demo/list-i-slovo.jpg'),
  'demo/mala-polica': require('../../../../assets/demo/mala-polica.jpg'),
};

/** A JSON picture value → something `<Image source>` accepts (or null). */
export function resolveImage(value: string | null | undefined): ImageSourcePropType | null {
  if (!value) return null;
  if (value.startsWith('https://') || value.startsWith('http://')) return { uri: value };
  return LOCAL_IMAGES[value] ?? null;
}
