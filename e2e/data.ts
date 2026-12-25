import { getSampleCafes } from "../cms/sample-data/cafes";
import { getSampleFestivals } from "../cms/sample-data/festivals";

// The tests run without a database, so the website shows these
export const cafes = getSampleCafes("nl");
export const festivals = getSampleFestivals("nl");

/** The cafes as shown on the map (see app/utils/getMapData.ts). */
export const mapData = cafes.map(({ slug, name, district }) => ({
  slug,
  name,
  district,
}));
