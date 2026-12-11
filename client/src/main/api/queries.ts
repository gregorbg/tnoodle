import type { GetWcifVariables, WcifPerson } from "./wca.ts";
import { defaultId, defaultWcif } from "../util/wcif.util.ts";
import { useSelector } from "react-redux";
import { useTNoodleApi, useTNoodleQueries, useWcaApi } from "./client.ts";
import {
    keepPreviousData,
    useIsMutating,
    useQuery,
} from "@tanstack/react-query";
import { getWcifQueryKey } from "./wca.tanstack.ts";
import {
    buildFmcExtension,
    buildMbldExtension,
    copiesExtensionId,
    fmcTranslationsExtensionId,
    getDefaultCopiesExtension,
    mbldCubesExtensionId,
    setExtensionLazily,
} from "../util/extension.util.ts";
import { MBLD_DEFAULT } from "../constants/wca.constants.ts";
import type { RootState } from "../redux/types.ts";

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

export const useCompetitionWcif = () => {
    const competitionId = useSelector(
        (state: RootState) => state.sidebarSlice.competitionId,
    );

    const tnoodleQueries = useTNoodleQueries();
    const { data: backendFormatVersion } = useQuery(
        tnoodleQueries.getBackendWcifVersionOptions(),
    );

    return useCompetitionWcifQuery(competitionId, backendFormatVersion);
};

const useCompetitionWcifQuery = (
    competitionId?: string,
    formatVersion?: string,
) => {
    const wcaApiClient = useWcaApi();
    const wcifParams = getWcifParams(competitionId, formatVersion);

    const tnoodleApiClient = useTNoodleApi();

    return useQuery({
        queryKey: getWcifQueryKey(wcifParams),
        queryFn: async ({ client, signal }) => {
            const wcif = await wcaApiClient.getWcif(wcifParams!, { signal });

            const [fmcTranslations, mbldScrambleCount] = await Promise.all([
                tnoodleApiClient.calculateSuggestedFmcTranslations(
                    {
                        body: wcif.persons,
                    },
                    { signal },
                ),
                tnoodleApiClient.calculateMbldBest(
                    {
                        body: wcif.persons,
                    },
                    { signal },
                ),
            ]);

            client.setQueryData(
                getSuggestedFmcTranslationsKey(wcif.persons),
                fmcTranslations,
            );
            client.setQueryData(
                getBestMbldAttemptKey(wcif.persons),
                mbldScrambleCount,
            );

            return {
                ...wcif,
                events: wcif.events.map((wcifEvent) => {
                    const roundsExtended = {
                        ...wcifEvent,
                        rounds: wcifEvent.rounds.map((eventRound) =>
                            setExtensionLazily(
                                eventRound,
                                copiesExtensionId,
                                getDefaultCopiesExtension,
                            ),
                        ),
                    };

                    const fmcExtended = setExtensionLazily(
                        roundsExtended,
                        fmcTranslationsExtensionId,
                        () => buildFmcExtension(fmcTranslations),
                    );

                    return {
                        ...fmcExtended,
                        rounds: fmcExtended.rounds.map((eventRound) =>
                            setExtensionLazily(
                                eventRound,
                                mbldCubesExtensionId,
                                () =>
                                    buildMbldExtension(
                                        mbldScrambleCount?.attempted ||
                                            MBLD_DEFAULT,
                                    ),
                            ),
                        ),
                    };
                }),
            };
        },
        enabled: competitionId !== undefined,
        initialData: () =>
            competitionId === undefined ? defaultWcif : undefined,
        placeholderData: keepPreviousData,
    });
};

export const useFolderName = () => {
    const { data: wcif = defaultWcif } = useCompetitionWcif();
    const isManualGeneration = useIsManualGeneration();

    const folderNameOverride = useSelector(
        (state: RootState) => state.scramblingSlice.folderName,
    );

    return isManualGeneration ? folderNameOverride : wcif.name;
}
