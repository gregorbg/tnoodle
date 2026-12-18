import type { Wcif, WcifEvent, WcifRound } from "../api/wca.schemas.ts";
import type { EventOverride, WcifState } from "../redux/WcifSlice.ts";
import type { WcaEvent } from "../api/tnoodle.schemas.ts";
import {
    buildColorSchemeExtension,
    buildCopiesExtension,
    buildFmcExtension,
    buildFrontendStatusExtension,
    buildMbldExtension,
    colorSchemeExtensionId,
    copiesExtensionId,
    fmcTranslationsExtensionId,
    frontendStatusExtensionId,
    mbldCubesExtensionId,
    setExtensionLazily,
} from "./extension.util.ts";
import { isUsingStaging } from "../api/wca.oidc.ts";

const extendRound = (wcifRound: WcifRound, eventState: EventOverride) => {
    const roundOverrides = eventState.roundOverrides?.[wcifRound.id];

    if (roundOverrides === undefined) {
        return wcifRound;
    }

    const extendedRound = {
        ...wcifRound,
        format: roundOverrides.formatId ?? wcifRound.format,
        scrambleSetCount:
            roundOverrides.scrambleSetCount ?? wcifRound.scrambleSetCount,
    };

    return setExtensionLazily(extendedRound, copiesExtensionId, () => {
        if (roundOverrides.numCopies !== undefined) {
            return buildCopiesExtension(roundOverrides.numCopies);
        }
    });
};

const augmentEvent = (
    event: WcifEvent,
    wcifState: WcifState,
    wcaEvent: WcaEvent,
) => {
    // TODO the recommended values and default values have to be compiled in
    //   (same fallback ruleset as in picker addons)
    // FIXME this can probably also have a test to make sure that entering nothing
    //   indeed sends over the recommended server values
    if (wcaEvent === undefined) {
        return event;
    } else if (wcaEvent.is_fewest_moves) {
        return setExtensionLazily(event, fmcTranslationsExtensionId, () => {
            if (wcifState.fmcLanguages !== undefined) {
                return buildFmcExtension(wcifState.fmcLanguages);
            }
        });
    } else if (wcaEvent.is_multiple_blindfolded) {
        return setExtensionLazily(event, mbldCubesExtensionId, () => {
            if (wcifState.mbldCubes !== undefined) {
                return buildMbldExtension(wcifState.mbldCubes);
            }
        });
    }

    return event;
};

const extendEvent = (wcifEvent: WcifEvent, wcifState: WcifState, wcaEvent: WcaEvent) => {
    const eventOverrides = wcifState.eventOverrides[wcifEvent.id];

    if (eventOverrides === undefined) {
        return wcifEvent;
    }

    const withExtendedRounds = {
        ...wcifEvent,
        rounds: wcifEvent.rounds.map((wcifRound) => {
            return extendRound(wcifRound, eventOverrides);
        }),
    };

    const withEventSpecific = augmentEvent(withExtendedRounds, wcifState, wcaEvent);

    return setExtensionLazily(withEventSpecific, colorSchemeExtensionId, () => {
        if (eventOverrides.colorScheme !== undefined) {
            return buildColorSchemeExtension(eventOverrides.colorScheme);
        }
    });
};

export const generateWcifRound = (wcaEvent: WcaEvent, roundNum: number) => ({
    id: wcaEvent.id + "-r" + (roundNum + 1),
    format: wcaEvent.format_ids[0] ?? "a",
    scrambleSetCount: 1,
    extensions: [],
});

export const generateWcifEvent = (
    wcaEvent: WcaEvent,
    rounds: WcifRound[] = [],
) => ({
    id: wcaEvent.id,
    rounds,
    extensions: [],
});

const compileEvent = (wcaEvent: WcaEvent, eventState: EventOverride) => {
    const compiledRounds = Array.from(
        { length: eventState.numRounds },
        (_, index) => generateWcifRound(wcaEvent, index),
    );

    return generateWcifEvent(wcaEvent, compiledRounds);
};

const compileEvents = (wcaEvents: WcaEvent[], wcifState: WcifState) => {
    return wcaEvents
        .map((wcaEvent) => {
            const eventState = wcifState.eventOverrides[wcaEvent.id];

            if (eventState === undefined || eventState.numRounds === 0) {
                return undefined;
            }

            return compileEvent(wcaEvent, eventState);
        })
        .filter((event) => event !== undefined);
};

const buildBlankWcif = (formatVersion: string, folderName: string) => ({
    id: folderName.normalize("NFD").replace(/\W/giu, ""),
    formatVersion,
    name: folderName,
    shortName: folderName,
    events: [],
    persons: [],
    schedule: { numberOfDays: 0, venues: [] },
    extensions: [],
});

export const compileWcif = ({
    wcif,
    wcifState,
    formatVersion,
    folderName,
    wcaEvents,
}: {
    wcif?: Wcif;
    wcifState: WcifState;
    formatVersion: string;
    folderName: string;
    wcaEvents: WcaEvent[];
}): Wcif => {
    const baseWcif = {
        ...buildBlankWcif(formatVersion, folderName),
        events: compileEvents(wcaEvents, wcifState),
        ...wcif,
    };

    const extendedWcif = {
        ...baseWcif,
        events: baseWcif.events.map((event) => {
            // FIXME Grrr exclamation mark
            const locatedEvent = wcaEvents.find((e) => e.id === event.id)!;
            return extendEvent(event, wcifState, locatedEvent);
        }),
    };

    return setExtensionLazily(extendedWcif, frontendStatusExtensionId, () => buildFrontendStatusExtension({
        isStaging: isUsingStaging(),
        // TODO pass in actual values instead of dummy defaults
        isManual: false,
        isSignedBuild: false,
        isAllowedVersion: false,
    }))
};
