import { type FormEvent, useMemo, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ScrambleClient } from "../api/tnoodle.socket";
import { isUsingStaging } from "../api/wca.oidc";
import type { RootState } from "../redux/types.ts";
import {
    resetScramblingProgressCurrent,
    setScramblingProgressCurrentEvent,
    setScramblingProgressTarget,
} from "../redux/ScramblingSlice.ts";
import EntryInterface from "./EntryInterface";
import EventPickerTable from "./EventPickerTable";
import Interceptor from "./Interceptor";
import "./Main.css";
import VersionInfo from "./VersionInfo";
import { useAuth } from "react-oidc-context";
import { convertToBlob } from "../util/data.util.ts";
import {
    findExtension,
    frontendStatusExtensionId,
} from "../util/extension.util.ts";
import type { Wcif } from "../api/wca.schemas.ts";
import { useMutation } from "@tanstack/react-query";
import { isEqual } from "lodash";
import {
    SCRAMBLING_MUTATION_KEY,
    useCompetitionWcif,
    useIsManualGeneration,
    useWcaEvents,
} from "../api/queries.ts";
import { compileWcif } from "../util/wcif.util.ts";

const Main = () => {
    const password = useSelector(
        (state: RootState) => state.scramblingSlice.password,
    );
    const folderName = useSelector(
        (state: RootState) => state.scramblingSlice.folderName,
    );

    const wcifState = useSelector((state: RootState) => state.wcifSlice);

    const { data: wcif } = useCompetitionWcif();
    const { data: wcaEvents = [] } = useWcaEvents();

    const isManualGeneration = useIsManualGeneration();

    const interceptorRef = useRef<Interceptor>(null);

    const oidcAuth = useAuth();

    const dispatch = useDispatch();

    const onScrambleHandShake = (payload: Record<string, number>) =>
        dispatch(setScramblingProgressTarget(payload));

    const onScrambleProgress = (eventId: string) =>
        dispatch(setScramblingProgressCurrentEvent(eventId));

    const onScrambleCompleted = () =>
        dispatch(resetScramblingProgressCurrent());

    const {
        data: fileZip,
        mutate: generateZip,
        isPending: generatingScrambles,
        variables: lastSubmittedPayload,
    } = useMutation({
        mutationKey: SCRAMBLING_MUTATION_KEY,
        mutationFn: async ({
            submitWcif,
            submitPassword,
        }: {
            submitWcif: Wcif;
            submitPassword: string;
        }) => {
            const scrambleClient = new ScrambleClient(
                onScrambleHandShake,
                onScrambleProgress,
            );

            const rawBlobResult = await scrambleClient.loadScrambles(
                {
                    wcif: submitWcif,
                    zipPassword:
                        submitPassword.length === 0 ? null : submitPassword,
                },
                submitWcif.id,
            );

            return await convertToBlob(rawBlobResult);
        },
        onError: interceptorRef.current?.updateMessage,
        onSettled: onScrambleCompleted,
    });

    const compiledWcif = useMemo(() => {
        return compileWcif({
            wcif,
            wcifState,
            formatVersion: "1.2.3",
            wcaEvents,
            folderName,
        });
    }, [wcif, wcifState]);

    const payloadForSubmission = useMemo(() => {
        return {
            submitWcif: compiledWcif,
            submitPassword: password,
        };
    }, [compiledWcif, password]);

    const inputsChanged = useMemo(
        () => !isEqual(payloadForSubmission, lastSubmittedPayload),
        [payloadForSubmission, lastSubmittedPayload],
    );

    const onSubmit = (evt: FormEvent) => {
        evt.preventDefault();

        if (generatingScrambles) {
            return;
        }

        if (fileZip !== undefined && !inputsChanged) {
            const lastSubmittedWcif = lastSubmittedPayload.submitWcif;
            downloadZip(fileZip, lastSubmittedWcif);
        } else {
            generateZip(payloadForSubmission);
        }
    };

    const downloadZip = (blob: Blob, submittedWcif: Wcif) => {
        // We use the unofficialZip to stamp .zip in order to prevent delegates / organizers mistakes.
        // If TNoodle version is not official (as per VersionInfo) or if we generate scrambles using
        // a competition from staging, add a [Unofficial]
        const frontendStatusExtension = findExtension(
            submittedWcif,
            frontendStatusExtensionId,
        );

        const isValidSignedBuild = frontendStatusExtension?.data.isSignedBuild;
        const isAllowedVersion = frontendStatusExtension?.data.isAllowedVersion;

        const officialZipStatus = isValidSignedBuild && isAllowedVersion;

        const isUnofficialZip =
            !officialZipStatus || (!isManualGeneration && isUsingStaging());

        const fileName =
            (isUnofficialZip ? "[UNOFFICIAL] " : "") +
            submittedWcif.id +
            ".zip";

        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = fileName;
        link.target = "_blank";
        link.setAttribute("type", "hidden");

        // This is needed for firefox
        document.body.appendChild(link);

        link.click();
        link.remove();
    };

    const appOnlineMode = !!import.meta.env.VITE_TNOODLE_ONLINE_MODE;

    const scrambleButton = () => {
        if (generatingScrambles) {
            return (
                <button
                    className="btn btn-primary button-transparent form-control"
                    title="Wait until the process is done"
                    disabled
                >
                    Generating Scrambles
                </button>
            );
        }

        if (fileZip !== undefined && !inputsChanged) {
            return (
                <button type="submit" className="btn btn-success form-control">
                    Download Scrambles
                </button>
            );
        }

        // At least 1 events must have at least 1 round.
        const anyEventHasRounds = compiledWcif.events.some(
            (event) => event.rounds.length > 0,
        );

        const isLoggedCompSelection =
            !isManualGeneration && oidcAuth.isAuthenticated;
        const isOnlineLocked = appOnlineMode && !isLoggedCompSelection;

        const disableScrambleButton = !anyEventHasRounds || isOnlineLocked;

        // In case the user did not select any events, we make the button a little more transparent than disabled
        const btnClass =
            "btn btn-primary form-control" +
            (disableScrambleButton ? " button-transparent" : "");

        return (
            <button
                type="submit"
                className={btnClass}
                disabled={disableScrambleButton}
                title={
                    !anyEventHasRounds
                        ? "No events selected."
                        : isOnlineLocked
                          ? "You must be logged in and pick a competition"
                          : ""
                }
            >
                Generate Scrambles
            </button>
        );
    };

    return (
        <form onSubmit={onSubmit}>
            <div className="sticky-top bg-light">
                <Interceptor ref={interceptorRef} />
                <VersionInfo />
                <div className="container-fluid pt-2">
                    <div className="row g-3 pb-3 align-items-end">
                        <EntryInterface />
                        <div className="col-sm-4">{scrambleButton()}</div>
                    </div>
                </div>
            </div>
            <EventPickerTable />
        </form>
    );
};

export default Main;
