import { useCallback, useEffect, useMemo, useState } from "react";
import { Collapse, Spinner } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import logo from "../assets/tnoodle_logo.svg";
import type RootState from "../model/RootState";
import {
    setCompetitionId,
    setIsUsingStaging,
    setShowColorPicker,
} from "../redux/ScramblerSlice.ts";
import { getDefaultCompetitionName } from "../util/competition.name.util";
import {
    deleteParameter,
    getQueryParameter, hasQueryParameter,
    setQueryParameter,
} from "../util/query.param.util";
import { defaultWcif } from "../util/wcif.util";
import "./SideBar.css";
import { useAuth } from "react-oidc-context";
import { loginWithMode } from "../api/wca.oidc";
import { useWcaQueries } from "../api/client.ts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getCompetitionsQueryKey, getMeQueryKey } from "../api/wca.tanstack.ts";
import {
    useCompetitionWcif,
    useIsGeneratingScrambles,
} from "../api/queries.ts";

const SideBar = () => {
    const showColorPicker = useSelector(
        (state: RootState) => state.scramblerSlice.showColorPicker,
    );
    const isUsingStaging = useSelector(
        (state: RootState) => state.scramblerSlice.isUsingStaging,
    );

    const generatingScrambles = useIsGeneratingScrambles();

    const { data: wcif = defaultWcif, isLoading: loadingCompetitionInfo } =
        useCompetitionWcif();

    const [isOpen, setIsOpen] = useState(true);

    const handleIsOpen = useCallback(
        () => setIsOpen(window.innerWidth > 992),
        [setIsOpen],
    );

    useEffect(() => {
        window.addEventListener("resize", handleIsOpen);

        return () => window.removeEventListener("resize", handleIsOpen);
    }, [handleIsOpen]);

    const oidcAuth = useAuth();
    const queryClient = useQueryClient();

    // analog cleanup after logout: The user identity is not encoded
    //   into the endpoint query keys (it is implicit via auth token)
    //   so we need to make sure Tanstack Query flushes after logging out.
    if (!oidcAuth.isAuthenticated) {
        queryClient.removeQueries({ queryKey: getMeQueryKey(), exact: true });
        queryClient.removeQueries({ queryKey: getCompetitionsQueryKey() });
    }

    const wcaQueries = useWcaQueries();

    const { data: userMe, isLoading: loadingUser } = useQuery({
        ...wcaQueries.getMeOptions(),
        enabled: oidcAuth.isAuthenticated,
        select: (data) => data.me,
    });

    const startDate = useMemo(() => {
        const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        // Don't need millisecond precision, WCA only stores competition dates.
        cutoff.setUTCHours(0, 0, 0, 0);

        return cutoff;
    }, []);

    const { data: upcomingCompetitions, isLoading: loadingCompetitions } =
        useQuery({
            ...wcaQueries.getCompetitionsOptions({
                query: {
                    managed_by_me: true,
                    start: startDate.toISOString(),
                    sort: "start_date",
                },
            }),
            enabled: oidcAuth.isAuthenticated,
        });

    const competitions = useMemo(() => {
        if (
            wcif.id === defaultWcif.id ||
            wcif.name === getDefaultCompetitionName()
        ) {
            return upcomingCompetitions || [];
        }

        if (upcomingCompetitions === undefined) {
            return [{ id: wcif.id, name: wcif.name }];
        }

        const queryParamId = getQueryParameter("competitionId");
        const isUpcoming = upcomingCompetitions.some(
            (comp) => comp.id === queryParamId,
        );

        if (isUpcoming) {
            return upcomingCompetitions;
        } else {
            return [...upcomingCompetitions, { id: wcif.id, name: wcif.name }];
        }
    }, [wcif, upcomingCompetitions]);

    const dispatch = useDispatch();

    const pluralize = (string: string, number: number) =>
        string + (number > 1 ? "s" : "");

    const handleManualSelection = useCallback(() => {
        dispatch(setCompetitionId(undefined));
        deleteParameter("competitionId");
    }, [dispatch]);

    const handleCompetitionSelection = useCallback(
        (competitionId: string) => {
            setQueryParameter("competitionId", competitionId);
            dispatch(setCompetitionId(competitionId));
        },
        [dispatch],
    );

    const hasStagingParameter = hasQueryParameter("staging");

    const toggleStagingLogin = (shouldUseStaging: boolean) => {
        dispatch(setIsUsingStaging(shouldUseStaging));
        setQueryParameter("staging", shouldUseStaging.toString());
    }

    const logInButton = () => {
        return (
            <div className="vstack gap-2">
                <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    onClick={() =>
                        oidcAuth.isAuthenticated
                            ? oidcAuth.removeUser()
                            : loginWithMode(oidcAuth)
                    }
                    disabled={generatingScrambles}
                >
                    Log {oidcAuth.isAuthenticated ? "Out" : "In"}
                </button>
                {!!userMe && (
                    <p className="text-white">
                        Welcome, {userMe.name}.
                        {!!competitions &&
                            ` You have ${
                                competitions.length
                            } manageable ${pluralize(
                                " competition",
                                competitions.length,
                            )} upcoming.`}
                    </p>
                )}
            </div>
        );
    };

    const loadingElement = (text: string) => (
        <div className="text-white">
            <Spinner animation="border" role="status" />
            <p>{text}...</p>
        </div>
    );

    const loadingArea = () => {
        if (loadingUser) {
            return loadingElement("Loading user");
        }

        if (loadingCompetitions) {
            return loadingElement("Loading competitions");
        }

        if (loadingCompetitionInfo) {
            return loadingElement("Loading competition information");
        }
    };

    const settingsArea = () => (
        <>
            <div className="form-check form-switch text-white">
                <input
                    type="checkbox"
                    role="switch"
                    className="form-check-input"
                    id="colorPicker"
                    disabled={generatingScrambles}
                    checked={showColorPicker}
                    onChange={(e) =>
                        dispatch(setShowColorPicker(e.target.checked))
                    }
                />
                <label className="form-check-label" htmlFor="colorPicker">
                    Show color scheme pickers
                </label>
            </div>
            {hasStagingParameter && (
                <div className="form-check form-switch text-white">
                    <input
                        type="checkbox"
                        role="switch"
                        className="form-check-input"
                        id="stagingToggle"
                        disabled={generatingScrambles}
                        checked={isUsingStaging}
                        onChange={(e) => toggleStagingLogin(e.target.checked)}
                    />
                    <label className="form-check-label" htmlFor="stagingToggle">
                        Log in via Staging
                    </label>
                </div>
            )}
        </>
    );

    return (
        <div className="h-100 pb-2">
            <div className="d-flex flex-lg-column align-items-center overflow-hidden">
                <img
                    className="tnoodle-logo mt-2"
                    src={logo}
                    alt="TNoodle logo"
                />
                <h1 className="display-3" id="title">
                    TNoodle
                </h1>
                <button
                    type="button"
                    className="btn btn-primary btn-lg btn-outline-light ms-auto d-lg-none"
                    onClick={() => setIsOpen(!isOpen)}
                    disabled={generatingScrambles}
                    aria-label="Toggle menu"
                    aria-expanded={isOpen}
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 30 30"
                        width={30}
                        height={30}
                    >
                        <path
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeMiterlimit={10}
                            d="M4 7h22M4 15h22M4 23h22"
                        />
                    </svg>
                </button>
            </div>
            <Collapse in={isOpen} className="mt-2">
                <div className="vstack gap-2">
                    {settingsArea()}
                    {!!competitions && (
                        <div className="vstack gap-2">
                            {competitions.length > 0 && (
                                <button
                                    id="manual-selection-button"
                                    type="button"
                                    className="btn btn-primary btn-lg btn-outline-light"
                                    onClick={handleManualSelection}
                                    disabled={generatingScrambles}
                                >
                                    Manual Selection
                                </button>
                            )}
                            <div className="btn-group-vertical" role="group">
                                {competitions.map((competition) => (
                                    <button
                                        key={competition.id}
                                        type="button"
                                        className="btn btn-primary btn-lg"
                                        disabled={generatingScrambles}
                                        onClick={() =>
                                            handleCompetitionSelection(
                                                competition.id,
                                            )
                                        }
                                    >
                                        {competition.name}
                                    </button>
                                ))}
                            </div>
                            {loadingArea()}
                        </div>
                    )}
                    {logInButton()}
                </div>
            </Collapse>
        </div>
    );
};

export default SideBar;
