import { findCutout } from "./cutouts";
import { embedPhoto } from "./embed";
import { mlbPhotoUrl } from "./mlb";

const IMAGES = "https://img.mlbstatic.com/mlb-photos/image/upload";

// What MLB serves for players without the photo, at the sizes used below.
export const PLACEHOLDER_ETAGS: ReadonlySet<string> = new Set([
  '"2b3616da07a3601b324d693aaf7ac857"', // portrait
  '"896ef65951e7aa3270ce19e5bf507a01"', // action
]);

export function portraitUrl(id: string): string {
  return `${IMAGES}/w_600,q_auto:best/v1/people/${id}/headshot/67/current`;
}

export type CardPhotos = {
  photoUrl: string | null;
  actionUrl: string | null;
  cutout: string | null;
};

/**
 * Photos for a card front, as data URLs. MLB has larger ones than the small
 * round headshot, but only for players who have that headshot too.
 */
export async function loadCardPhotos(
  id: string,
  photoUrl: string | null,
  withAction: boolean,
): Promise<CardPhotos> {
  const hasMlbPhotos = photoUrl === mlbPhotoUrl(id);
  const large = (url: string) =>
    hasMlbPhotos ? embedPhoto(url, PLACEHOLDER_ETAGS) : null;

  const [portrait, action] = await Promise.all([
    large(portraitUrl(id)),
    withAction ? large(`${IMAGES}/w_1800,q_auto:best/v1/people/${id}/action/hero/current`) : null,
  ]);
  return {
    photoUrl: portrait ?? (await embedPhoto(photoUrl)),
    actionUrl: action,
    cutout: findCutout(id, portrait),
  };
}
