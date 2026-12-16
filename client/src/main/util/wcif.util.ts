import type { Wcif, WcifEvent, WcifRound } from "../api/wca.schemas.ts";
import type { EventOverride, WcifState } from "../redux/WcifSlice.ts";
import type { WcaEvent } from "../api/tnoodle.schemas.ts";
import {
    buildFmcExtension,
    buildMbldExtension,
    fmcTranslationsExtensionId,
    mbldCubesExtensionId,
    setExtensionLazily,
} from "./extension.util.ts";

const generateDefaultEvent = (
    event: WcaEvent,
    rounds: WcifRound[] = [],
): WcifEvent => {
    return {
        id: event.id,
        rounds,
        extensions: [],
    };
};

const generateDefaultRound = (
    event: WcaEvent,
    numZeroBased: number,
): WcifRound => {
    return {
        id: event.id + "-r" + (numZeroBased + 1),
        format: event.format_ids[0] ?? "a",
        scrambleSetCount: 1,
        extensions: [],
    };
};

const compileEvent = (wcaEvent: WcaEvent, eventState: EventOverride) => {
    const compiledRounds = Array.from(
        { length: eventState.numRounds },
        (_, index) => {
            const compiledRound = generateDefaultRound(wcaEvent, index);

            const roundOverrides =
                eventState.roundOverrides?.[compiledRound.id];

            if (roundOverrides === undefined) {
                return compiledRound;
            }

            return {
                ...compiledRound,
                format: roundOverrides.formatId ?? compiledRound.format,
                scrambleSetCount:
                    roundOverrides.scrambleSetCount ??
                    compiledRound.scrambleSetCount,
            };
        },
    );

    return generateDefaultEvent(wcaEvent, compiledRounds);
};

export const pickWcifEvent = (
    wcif: Wcif | undefined,
    wcifState: WcifState,
    wcaEvent: WcaEvent,
    isManualGeneration: boolean,
) => {
    // TODO can this be replaced by checking wcif for undefined-ness?
    if (isManualGeneration) {
        const eventOverrides = wcifState.eventOverrides[wcaEvent.id];
        const defaultNumRounds = wcaEvent.id === "333" ? 1 : 0;

        return compileEvent(wcaEvent, {
            ...eventOverrides,
            numRounds: eventOverrides?.numRounds ?? defaultNumRounds,
        });
    }

    return wcif?.events?.find((item) => item.id === wcaEvent.id);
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
        // TODO copies, color schemes
        events: baseWcif.events.map((event) =>
            augmentWcifEvent(event, wcifState, wcaEvents),
        ),
    };
};
