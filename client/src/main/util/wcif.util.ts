import { getDefaultCompetitionName } from "./competition.name.util";
import type { Wcif, WcifEvent, WcifRound } from "../api/wca.schemas.ts";

// Add 1 round of 3x3x3
const default333: WcifEvent = {
    id: "333",
    rounds: [
        {
            format: "a",
            id: "333-r1",
            scrambleSetCount: 1,
            extensions: [],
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

export const generateDefaultEvent = (eventId: string, rounds: WcifRound[] = []): WcifEvent => {
    return {
        id: eventId,
        rounds,
        extensions: [],
    };
};

export const generateDefaultRound = (
    eventId: string,
    numZeroBased: number,
    formatId: string,
): WcifRound => {
    return {
        id: eventId + "-r" + (numZeroBased + 1),
        format: formatId,
        scrambleSetCount: 1,
        extensions: [],
    };
};

export const pickWcifEvent = (wcif: Wcif | undefined, eventId: string, isManualGeneration: boolean) => {
    if (isManualGeneration) {
        const defaultRounds = eventId === "333" ? [generateDefaultRound(eventId, 0, "a")] : [];

        return generateDefaultEvent(eventId, defaultRounds);
    }

    return wcif?.events?.find((item) => item.id === eventId);
};
