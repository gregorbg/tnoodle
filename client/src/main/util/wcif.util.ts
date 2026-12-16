import type { Wcif, WcifEvent, WcifRound } from "../api/wca.schemas.ts";
import type { EventOverride, WcifState } from "../redux/WcifSlice.ts";
import type { WcaEvent } from "../api/tnoodle.schemas.ts";
import {
    buildColorSchemeExtension,
    buildCopiesExtension,
    buildFmcExtension,
    buildMbldExtension,
    colorSchemeExtensionId,
    copiesExtensionId,
    fmcTranslationsExtensionId,
    mbldCubesExtensionId,
    setExtensionLazily,
} from "./extension.util.ts";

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

const extendEvent = (wcifEvent: WcifEvent, wcifState: WcifState) => {
    const eventOverrides = wcifState.eventOverrides[wcifEvent.id];

    if (eventOverrides === undefined) {
        return wcifEvent;
    }

    const extendedRounds = {
        ...wcifEvent,
        rounds: wcifEvent.rounds.map((wcifRound) => {
            return extendRound(wcifRound, eventOverrides);
        }),
    };

    return setExtensionLazily(extendedRounds, colorSchemeExtensionId, () => {
        if (eventOverrides.colorScheme !== undefined) {
            return buildColorSchemeExtension(eventOverrides.colorScheme);
        }
    });
};

const compileEvent = (wcaEvent: WcaEvent, eventState: EventOverride) => {
    const compiledRounds = Array.from(
        { length: eventState.numRounds },
        (_, index) => {
            const defaultRound = {
                id: wcaEvent.id + "-r" + (index + 1),
                format: wcaEvent.format_ids[0] ?? "a",
                scrambleSetCount: 1,
                extensions: [],
            };

            return extendRound(defaultRound, eventState);
        },
    );

    return {
        id: wcaEvent.id,
        rounds: compiledRounds,
        extensions: [],
    };
};

export const pickWcifEvent = (
    wcif: Wcif | undefined,
    wcifState: WcifState,
    wcaEvent: WcaEvent,
    isManualGeneration: boolean,
) => {
    const eventOverrides = wcifState.eventOverrides[wcaEvent.id];

    // TODO can this be replaced by checking wcif for undefined-ness?
    if (isManualGeneration) {
        const defaultNumRounds = wcaEvent.id === "333" ? 1 : 0;

        return compileEvent(wcaEvent, {
            ...eventOverrides,
            numRounds: eventOverrides?.numRounds ?? defaultNumRounds,
        });
    }

    const locatedEvent = wcif?.events?.find((item) => item.id === wcaEvent.id);

    if (locatedEvent === undefined) {
        return undefined;
    }

    return extendEvent(locatedEvent, wcifState);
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

const augmentWcifEvent = (
    event: WcifEvent,
    wcifState: WcifState,
    wcaEvents: WcaEvent[],
) => {
    const wcaEvent = wcaEvents.find((wcaEvent) => wcaEvent.id === event.id);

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

    // TODO frontend status extension
    return {
        ...baseWcif,
        events: baseWcif.events.map((event) =>
            augmentWcifEvent(event, wcifState, wcaEvents),
        ).map((event) => extendEvent(event, wcifState)),
    };
};
