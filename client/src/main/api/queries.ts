import type { GetWcifVariables, Wcif, WcifPerson } from "./wca.ts";
import { useSelector } from "react-redux";
import { useTNoodleApi, useTNoodleQueries, useWcaQueries } from "./client.ts";
import {
    keepPreviousData,
    useIsMutating,
    useQuery,
} from "@tanstack/react-query";
import type { RootState } from "../redux/types.ts";
import { compileWcif } from "../util/wcif.util.ts";
import { useMemo } from "react";

const getWcifParams = (
    competitionId?: string,
    formatVersion?: string,
): GetWcifVariables | undefined => {
    if (competitionId === undefined || formatVersion === undefined) {
        return undefined;
    }

    return { path: { competitionId, formatVersion } };
};

const isManualGeneration = (competitionId?: string) => {
    return competitionId === undefined;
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
        currentProgram: wcaVersionInfo?.current,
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

export const useBackendFormatVersion = () => {
    const tnoodleQueries = useTNoodleQueries();
    return useQuery(tnoodleQueries.getBackendWcifVersionOptions());
};

export const useCompetitionWcif = () => {
    const competitionId = useSelector(
        (state: RootState) => state.sidebarSlice.competitionId,
    );

    const { data: backendFormatVersion } = useBackendFormatVersion();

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

    return isManualGeneration ? folderNameOverride : (wcif?.name ?? folderNameOverride);
};

export const useWcaEvents = () => {
    const tnoodleQueries = useTNoodleQueries();
    return useQuery(tnoodleQueries.getWcaEventsOptions());
};

export const useWcaFormats = () => {
    const tnoodleQueries = useTNoodleQueries();
    return useQuery(tnoodleQueries.getWcaFormatsOptions());
};

export const useCompiledWcif = () => {
    const { data: wcif } = useCompetitionWcif();
    const wcifState = useSelector((state: RootState) => state.wcifSlice);

    // TODO what about these defaults?
    const { data: formatVersion = "2.0.0" } = useBackendFormatVersion();
    const { data: wcaEvents = [] } = useWcaEvents();

    const folderName = useFolderName();

    return useMemo(() => compileWcif({
        wcif,
        wcifState,
        wcaEvents,
        folderName,
        formatVersion,
    }), [wcif, wcifState, wcaEvents, folderName, formatVersion]);
};
