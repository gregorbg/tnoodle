import type {
    GetWcifVariables,
    Wcif,
    WcifEvent,
    WcifPerson,
    WcifRound,
} from "./wca.ts";
import { defaultId, defaultWcif, generateDefaultRound } from "../util/wcif.util.ts";
import { useSelector } from "react-redux";
import {
    useTNoodleApi,
    useTNoodleQueries,
    useWcaQueries,
} from "./client.ts";
import {
    keepPreviousData,
    useIsMutating,
    useQuery,
} from "@tanstack/react-query";
import type { RootState } from "../redux/types.ts";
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
} from "../util/extension.util.ts";
import {
    FMC_LANGUAGES_DEFAULT,
    MBLD_DEFAULT,
} from "../constants/wca.constants.ts";

const getWcifParams = (
    competitionId?: string,
    formatVersion?: string,
): GetWcifVariables | undefined => {
    if (
        competitionId === undefined ||
        formatVersion === undefined ||
        competitionId === defaultId
    ) {
        return undefined;
    }

    return { path: { competitionId, formatVersion } };
};

export const useIsManualGeneration = () => {
    const competitionId = useSelector(
        (state: RootState) => state.sidebarSlice.competitionId,
    );

    return competitionId === undefined || competitionId === defaultId;
};

export const SCRAMBLING_MUTATION_KEY = ["scramble-zip"] as const;

export const useIsGeneratingScrambles = () => {
    const mutationCounter = useIsMutating({
        mutationKey: SCRAMBLING_MUTATION_KEY,
    });

    return mutationCounter > 0;
};

export const getSuggestedFmcTranslationsKey = (persons: WcifPerson[]) =>
    ["suggestedFmcTranslations", persons] as const;
export const getBestMbldAttemptKey = (persons: WcifPerson[]) =>
    ["bestMbldAttempt", persons] as const;

export const useBestMbldAttempt = (wcif: Wcif) => {
    const tnoodleApiClient = useTNoodleApi();

    return useQuery({
        queryKey: getBestMbldAttemptKey(wcif.persons),
        queryFn: (options) =>
            tnoodleApiClient.calculateMbldBest({ body: wcif.persons }, options),
        select: (data) => data?.attempted,
    });
}

export const useSuggestedFmcTranslations = (wcif: Wcif) => {
    const tnoodleApiClient = useTNoodleApi();

    return useQuery({
        queryKey: getSuggestedFmcTranslationsKey(wcif.persons),
        queryFn: (options) =>
            tnoodleApiClient.calculateSuggestedFmcTranslations(
                { body: wcif.persons },
                options,
            ),
    });
};

export const useCompetitionWcif = () => {
    const competitionId = useSelector(
        (state: RootState) => state.sidebarSlice.competitionId,
    );

    const tnoodleQueries = useTNoodleQueries();
    const { data: backendFormatVersion } = useQuery(
        tnoodleQueries.getBackendWcifVersionOptions(),
    );

    const wcifParams = getWcifParams(competitionId, backendFormatVersion);

    const wcaQueries = useWcaQueries();

    return useQuery({
        ...wcaQueries.getWcifOptions(wcifParams!),
        enabled: competitionId !== undefined,
        initialData: defaultWcif,
        placeholderData: keepPreviousData,
    });
};

export const useFolderName = () => {
    const { data: wcif } = useCompetitionWcif();
    const isManualGeneration = useIsManualGeneration();

    const folderNameOverride = useSelector(
        (state: RootState) => state.scramblingSlice.folderName,
    );

    return isManualGeneration ? folderNameOverride : wcif.name;
}

export const useCompiledWcif = (): Wcif => {
    const { data: queryWcif } = useCompetitionWcif();

    const { eventOverrides, fmcLanguages = FMC_LANGUAGES_DEFAULT, mbldCubes = MBLD_DEFAULT } = useSelector(
        (state: RootState) => state.wcifSlice,
    );

    return {
        ...queryWcif,
        events: queryWcif.events.map((wcifEvent) => {
            const localEventOverrides = eventOverrides[wcifEvent.id];
            const localNumRounds = localEventOverrides?.numRounds;

            const selectedRounds = wcifEvent.rounds.slice(0, localNumRounds);
            const localRounds = localNumRounds !== undefined ? Array.from({ length: localNumRounds }, (_, i) => wcifEvent.rounds[i] || generateDefaultRound(wcifEvent.id, i, 'a')) : selectedRounds;

            const mergedEvent: WcifEvent = {
                ...wcifEvent,
                rounds: localRounds.map((wcifRound) => {
                    const roundOverrides = localEventOverrides?.roundOverrides?.[wcifRound.id];
                    const { numCopies = 1 } = roundOverrides || {};

                    const configuredRound: WcifRound = {
                        ...wcifRound,
                        format: roundOverrides?.formatId || wcifRound.format,
                        scrambleSetCount: roundOverrides?.scrambleSetCount || wcifRound.scrambleSetCount,
                    };

                    return setExtensionLazily(
                        setExtensionLazily(
                            configuredRound,
                            copiesExtensionId,
                            () => buildCopiesExtension(numCopies),
                        ),
                        mbldCubesExtensionId,
                        () => buildMbldExtension(mbldCubes),
                    );
                }),
            };

            const eventWithColorScheme = setExtensionLazily(mergedEvent, colorSchemeExtensionId, () => {
                if (localEventOverrides?.colorScheme !== undefined) {
                    return buildColorSchemeExtension(localEventOverrides.colorScheme);
                }

                return null;
            });

            return setExtensionLazily(eventWithColorScheme, fmcTranslationsExtensionId, () => buildFmcExtension(fmcLanguages));
        }),
    };
}
