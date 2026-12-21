// Every resource is identified by a URI (requirement 2-A.2). Built in ONE place.
import { config } from '../config';

const base = () => `${config.publicUrl}/api`;

export const titleUrl = (tconst: string) => `${base()}/titles/${tconst}`;
export const nameUrl = (nconst: string) => `${base()}/names/${nconst}`;
export const meUrl = () => `${base()}/users/me`;
export const titleBookmarkUrl = (tconst: string) => `${meUrl()}/bookmarks/titles/${tconst}`;
export const nameBookmarkUrl = (nconst: string) => `${meUrl()}/bookmarks/names/${nconst}`;
export const historyUrl = (id: number | string) => `${meUrl()}/search-history/${id}`;
export const ratingUrl = (tconst: string) => `${meUrl()}/ratings/${tconst}`;
