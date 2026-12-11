import {
    getDefaultCompetitionName,
} from "./competition.name.util";
import {
    buildMbldExtension,
    getDefaultCopiesExtension,
} from "./extension.util.ts";
import type { Wcif, WcifEvent } from "../api/wca.schemas.ts";
import { MBLD_DEFAULT } from "../constants/wca.constants.ts";
import type { WcaEvent } from "../api/tnoodle.schemas.ts";

// Add 1 round of 3x3x3
const default333: WcifEvent = {
    id: "333",
    rounds: [
        {
            format: "a",
            id: "333-r1",
            scrambleSetCount: 1,
            extensions: [getDefaultCopiesExtension()],
        },
    ],
    extensions: [],
};

export const defaultId = "%DEFAULT%";
export const defaultName = getDefaultCompetitionName();

export const defaultWcif: Wcif = {
    formatVersion: "1.0",
    name: defaultName,
    shortName: defaultName,
    id: defaultId,
    events: [default333],
    persons: [],
    schedule: { numberOfDays: 0, venues: [] },
    extensions: [],
};

export const generateDefaultRound = (wcaEvent: WcaEvent, numZeroBased: number) => {
    const extensions = wcaEvent.is_multiple_blindfolded
        ? [getDefaultCopiesExtension(), buildMbldExtension(MBLD_DEFAULT)]
        : [getDefaultCopiesExtension()];

    return {
        id: wcaEvent.id + "-r" + (numZeroBased + 1),
        format: wcaEvent.format_ids[0],
        scrambleSetCount: 1,
        extensions,
    };
};
