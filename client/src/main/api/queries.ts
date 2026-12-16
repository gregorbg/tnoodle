import type {
    GetWcifVariables,
    Wcif,
    WcifEvent,
    WcifPerson,
    WcifRound,
} from "./wca.ts";
import {
    defaultId,
    defaultWcif,
    generateDefaultEvent,
    generateDefaultRound,
} from "../util/wcif.util.ts";
import { useSelector } from "react-redux";
import { useTNoodleApi, useTNoodleQueries, useWcaQueries } from "./client.ts";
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
    buildFrontendStatusExtension,
    buildMbldExtension,
    colorSchemeExtensionId,
    copiesExtensionId,
    fmcTranslationsExtensionId,
    frontendStatusExtensionId,
    mbldCubesExtensionId,
    setExtensionLazily,
} from "../util/extension.util.ts";
import {
    FMC_LANGUAGES_DEFAULT,
    MBLD_DEFAULT,
} from "../constants/wca.constants.ts";
import { isUsingStaging } from "./wca.oidc.ts";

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

const isManualGeneration = (competitionId?: string) => {
    return competitionId === undefined || competitionId === defaultId;
};

export const useIsManualGeneration = () => {
    const competitionId = useSelector(
        (state: RootState) => state.sidebarSlice.competitionId,
    );

    return isManualGeneration(competitionId);
};

export const SCRAMBLING_MUTATION_KEY = ["scramble-zip"] as const;

export const useIsGeneratingScrambles = () => {
    const mutationCounter = useIsMutating({
        mutationKey: SCRAMBLING_MUTATION_KEY,
    });

    return mutationCounter > 0;
};

export const useTNoodleVersionInfo = () => {
    const tnoodleQueries = useTNoodleQueries();

    return useQuery(tnoodleQueries.getVersionInfoOptions());
};

export const useWcaVersionInfo = () => {
    const wcaQueries = useWcaQueries();

    return useQuery(wcaQueries.getScrambleProgramOptions());
};

export const useVersionStatus = () => {
    const { data: tnoodleVersionInfo } = useTNoodleVersionInfo();
    const { data: wcaVersionInfo } = useWcaVersionInfo();

    const runningVersion =
        !!tnoodleVersionInfo?.project_name &&
        !!tnoodleVersionInfo.project_version
            ? `${tnoodleVersionInfo.project_name}-${tnoodleVersionInfo.project_version}`
            : "";

    const signatureValid =
        tnoodleVersionInfo?.is_signed_build &&
        tnoodleVersionInfo?.signature_key_bytes ===
            wcaVersionInfo?.publicKeyBytes;
    const versionAllowed = wcaVersionInfo?.allowed?.includes(runningVersion);

    return {
        runningVersion,
        signatureValid,
        versionAllowed,
    };
};

export const getSuggestedFmcTranslationsKey = (persons: WcifPerson[]) =>
    ["suggestedFmcTranslations", persons] as const;
export const getBestMbldAttemptKey = (persons: WcifPerson[]) =>
    ["bestMbldAttempt", persons] as const;

export const useBestMbldAttempt = (wcif?: Wcif) => {
    const tnoodleApiClient = useTNoodleApi();
    const wcifPersons = wcif?.persons ?? [];

    return useQuery({
        queryKey: getBestMbldAttemptKey(wcifPersons),
        queryFn: (options) =>
            tnoodleApiClient.calculateMbldBest({ body: wcifPersons }, options),
        select: (data) => data?.attempted,
        enabled: wcifPersons.length > 0,
    });
};

export const useSuggestedFmcTranslations = (wcif?: Wcif) => {
    const tnoodleApiClient = useTNoodleApi();
    const wcifPersons = wcif?.persons ?? [];

    return useQuery({
        queryKey: getSuggestedFmcTranslationsKey(wcifPersons),
        queryFn: (options) =>
            tnoodleApiClient.calculateSuggestedFmcTranslations(
                { body: wcifPersons },
                options,
            ),
        enabled: wcifPersons.length > 0,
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
        placeholderData: keepPreviousData,
    });
};

export const useFolderName = () => {
    const { data: wcif } = useCompetitionWcif();
    const isManualGeneration = useIsManualGeneration();

    const folderNameOverride = useSelector(
        (state: RootState) => state.scramblingSlice.folderName,
    );

    return isManualGeneration ? folderNameOverride : wcif?.name;
};

export const useCompiledWcif = (): Wcif => {
    const { data: queryWcif = defaultWcif } = useCompetitionWcif();
    const isManualWcif = isManualGeneration(queryWcif.id);

    const { eventOverrides, fmcLanguages, mbldCubes } = useSelector(
        (state: RootState) => state.wcifSlice,
    );

    const { data: fmcLanguagesSuggested = FMC_LANGUAGES_DEFAULT } =
        useSuggestedFmcTranslations(queryWcif);
    const { data: mbldCubesRecommended = MBLD_DEFAULT } =
        useBestMbldAttempt(queryWcif);

    const tnoodleQueries = useTNoodleQueries();
    const { data: wcaEvents } = useQuery(tnoodleQueries.getWcaEventsOptions());

    const selectedEvents = queryWcif.events;
    const localEvents = isManualWcif
        ? (wcaEvents?.map(
              (wcaEvent) =>
                  selectedEvents.find((evt) => evt.id === wcaEvent.id) ??
                  generateDefaultEvent(wcaEvent.id),
          ) ?? [])
        : selectedEvents;

    const compiledWcif = {
        ...queryWcif,
        events: localEvents.map((wcifEvent) => {
            const localEventOverrides = eventOverrides[wcifEvent.id];
            const localNumRounds = localEventOverrides?.numRounds;

            const wcaEvent = wcaEvents?.find((evt) => evt.id === wcifEvent.id);

            const selectedRounds = wcifEvent.rounds.slice(0, localNumRounds);
            const localRounds =
                localNumRounds !== undefined
                    ? Array.from(
                          { length: localNumRounds },
                          (_, i) =>
                              wcifEvent.rounds[i] ||
                              generateDefaultRound(
                                  wcifEvent.id,
                                  i,
                                  wcaEvent?.format_ids[0] ?? "a",
                              ),
                      )
                    : selectedRounds;

            const mergedEvent: WcifEvent = {
                ...wcifEvent,
                rounds: localRounds.map((wcifRound) => {
                    const roundOverrides =
                        localEventOverrides?.roundOverrides?.[wcifRound.id];
                    const { numCopies = 1 } = roundOverrides || {};

                    const configuredRound: WcifRound = {
                        ...wcifRound,
                        format: roundOverrides?.formatId || wcifRound.format,
                        scrambleSetCount:
                            roundOverrides?.scrambleSetCount ||
                            wcifRound.scrambleSetCount,
                    };

                    return setExtensionLazily(
                        setExtensionLazily(
                            configuredRound,
                            copiesExtensionId,
                            () => buildCopiesExtension(numCopies),
                        ),
                        mbldCubesExtensionId,
                        () =>
                            buildMbldExtension(
                                mbldCubes || mbldCubesRecommended,
                            ),
                    );
                }),
            };

            const eventWithColorScheme = setExtensionLazily(
                mergedEvent,
                colorSchemeExtensionId,
                () => {
                    if (localEventOverrides?.colorScheme !== undefined) {
                        return buildColorSchemeExtension(
                            localEventOverrides.colorScheme,
                        );
                    }

                    return null;
                },
            );

            return setExtensionLazily(
                eventWithColorScheme,
                fmcTranslationsExtensionId,
                () => buildFmcExtension(fmcLanguages || fmcLanguagesSuggested),
            );
        }),
    };

    const { signatureValid, versionAllowed } = useVersionStatus();

    return setExtensionLazily(compiledWcif, frontendStatusExtensionId, () =>
        buildFrontendStatusExtension({
            isStaging: isUsingStaging(),
            isManual: isManualWcif,
            isSignedBuild: signatureValid ?? false,
            isAllowedVersion: versionAllowed ?? false,
        }),
    );
};
