import { OverlayTrigger, ProgressBar, Tooltip } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import { MAX_WCA_ROUNDS } from "../constants/wca.constants";
import type { RootState } from "../redux/types.ts";
import type { WcaEvent } from "../api/tnoodle.schemas";
import type { WcifEvent } from "../api/wca.schemas";
import {
    copiesExtensionId,
    findExtension,
    colorSchemeExtensionId,
} from "../util/extension.util";
import "./EventPicker.css";
import FmcTranslationsDetail from "./FmcTranslationsDetail";
import MbldDetail from "./MbldDetail";
// @ts-ignore TS2882
import "@cubing/icons";
import React, { useCallback, useMemo, useState } from "react";
import SVG from "react-inlinesvg";
import SchemeColorPicker from "./SchemeColorPicker";
import { uniq } from "lodash";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useTNoodleQueries } from "../api/client.ts";
import {
    useIsGeneratingScrambles,
    useIsManualGeneration,
} from "../api/queries.ts";
import {
    setEventColorScheme,
    setEventNumberOfRounds,
    setRoundFormatId,
    setRoundNumberOfCopies,
    setRoundScrambleSetCount,
} from "../redux/WcifSlice.ts";

interface EventPickerProps {
    wcaEvent: WcaEvent;
    wcifEvent: WcifEvent;
}

const EventPicker = ({ wcaEvent, wcifEvent }: EventPickerProps) => {
    const scramblingProgressCurrent = useSelector(
        (state: RootState) => state.scramblingSlice.scramblingProgressCurrent,
    );
    const scramblingProgressTarget = useSelector(
        (state: RootState) => state.scramblingSlice.scramblingProgressTarget,
    );
    const showColorPicker = useSelector(
        (state: RootState) => state.sidebarSlice.showColorPicker,
    );

    const generatingScrambles = useIsGeneratingScrambles();
    const isManualGeneration = useIsManualGeneration();

    const isUiLocked = !isManualGeneration || generatingScrambles;

    const tnoodleQueries = useTNoodleQueries();

    const { data: wcaFormats } = useQuery(
        tnoodleQueries.getWcaFormatsOptions(),
    );
    const { data: wcaEvents } = useQuery(tnoodleQueries.getWcaEventsOptions());

    const { data: defaultColorScheme } = useQuery({
        ...tnoodleQueries.getDefaultColorSchemeOptions({
            path: { puzzleId: wcaEvent.puzzle_id },
        }),
        enabled: wcifEvent.rounds.length > 0,
    });

    const [showColorSchemeConfig, setShowColorSchemeConfig] =
        useState<boolean>(false);

    const colorScheme = useMemo(() => {
        return (
            findExtension(wcifEvent, colorSchemeExtensionId)?.data
                ?.colorScheme || defaultColorScheme
        );
    }, [wcifEvent, defaultColorScheme]);

    const { data: randomScramble, refetch: fetchScrambleQuery } = useQuery(
        tnoodleQueries.getRandomScrambleOptions({
            path: { puzzleId: wcaEvent.puzzle_id },
        }),
    );

    const { data: solvedPuzzleSvg } = useQuery(
        tnoodleQueries.paintScrambleOptions(
            {
                path: { puzzleId: wcaEvent.puzzle_id },
                query: { colorScheme },
            },
            { parseAs: "text" },
        ),
    );

    const { data: scrambledPuzzleSvg } = useQuery({
        ...tnoodleQueries.paintScrambleOptions(
            {
                path: { puzzleId: wcaEvent.puzzle_id },
                query: { scramble: randomScramble, colorScheme },
            },
            { parseAs: "text" },
        ),
        enabled: randomScramble !== undefined,
        placeholderData: keepPreviousData,
    });

    const fetchDisplayScramble = useCallback(
        (fetchNewScramble = true) => {
            // we need this additional boolean to make sure we can fetch only once
            // when the overlay is hidden, because its callback yields a `show` boolean.
            if (fetchNewScramble) {
                void fetchScrambleQuery();
            }
        },
        [fetchScrambleQuery],
    );

    const dispatch = useDispatch();

    const updateEventColorScheme = useCallback(
        (colorScheme: Record<string, string>) =>
            dispatch(
                setEventColorScheme({ eventId: wcifEvent.id, colorScheme }),
            ),
        [dispatch, wcifEvent.id],
    );

    const handleNumberOfRoundsChange = useCallback(
        (numRounds: number) =>
            dispatch(
                setEventNumberOfRounds({ eventId: wcifEvent.id, numRounds }),
            ),
        [dispatch, wcifEvent.id],
    );

    const handleRoundFormatChange = useCallback(
        (roundId: string, formatId: string) =>
            dispatch(
                setRoundFormatId({ eventId: wcifEvent.id, roundId, formatId }),
            ),
        [dispatch, wcifEvent.id],
    );

    const handleRoundScrambleSetCountChange = useCallback(
        (roundId: string, scrambleSetCount: number) =>
            dispatch(
                setRoundScrambleSetCount({
                    eventId: wcifEvent.id,
                    roundId,
                    scrambleSetCount,
                }),
            ),
        [dispatch, wcifEvent.id],
    );

    const handleRoundNumCopiesChange = useCallback(
        (roundId: string, numCopies: number) =>
            dispatch(
                setRoundNumberOfCopies({
                    eventId: wcifEvent.id,
                    roundId,
                    numCopies,
                }),
            ),
        [dispatch, wcifEvent.id],
    );

    const handleColorSchemeChange = (colorKey: string, hexColor: string) => {
        let newColorScheme = {
            ...colorScheme,
            [colorKey]: hexColor,
        };

        updateEventColorScheme(newColorScheme);
    };

    const abbreviate = (str: string) =>
        !!wcaFormats
            ? wcaFormats.find((format) => format.id === str)?.short_name
            : "-";

    const updateForeignColorScheme = (wcaEvent: WcaEvent) => {
        if (colorScheme !== undefined) {
            dispatch(
                setEventColorScheme({ eventId: wcaEvent.id, colorScheme }),
            );
        }
    };

    const maybeShowColorPicker = () => {
        if (!showColorSchemeConfig || wcifEvent.rounds.length === 0) {
            return;
        }

        if (colorScheme === undefined || defaultColorScheme === undefined) {
            return;
        }

        const defaultColors = uniq(Object.values(defaultColorScheme));

        const samePuzzleEvents =
            wcaEvents?.filter((event) => {
                return (
                    event.id !== wcaEvent.id &&
                    event.puzzle_id === wcaEvent.puzzle_id
                );
            }) ?? [];

        const samePuzzleGroupEvents =
            wcaEvents?.filter((event) => {
                return (
                    wcaEvent.puzzle_group_id !== undefined &&
                    event.id !== wcaEvent.id &&
                    event.puzzle_group_id === wcaEvent.puzzle_group_id
                );
            }) ?? [];

        return (
            <tr className="table-light">
                <th scope="col" colSpan={4}>
                    <table className={"table table-borderless"}>
                        <tbody>
                            <tr>
                                {Object.keys(colorScheme).map((colorKey) => {
                                    return (
                                        <td key={colorKey}>
                                            <SchemeColorPicker
                                                defaultColors={defaultColors}
                                                colorKey={colorKey}
                                                colorValue={
                                                    colorScheme[colorKey]
                                                }
                                                onColorChange={(hexColor) =>
                                                    handleColorSchemeChange(
                                                        colorKey,
                                                        hexColor,
                                                    )
                                                }
                                            />
                                        </td>
                                    );
                                })}
                            </tr>
                            <tr>
                                <td colSpan={defaultColors.length}>
                                    <button
                                        type="button"
                                        className="btn btn-warning me-4"
                                        onClick={() =>
                                            updateEventColorScheme(
                                                defaultColorScheme,
                                            )
                                        }
                                        disabled={generatingScrambles}
                                    >
                                        Reset to default
                                    </button>
                                    {samePuzzleEvents.length > 0 && (
                                        <button
                                            type="button"
                                            className="btn btn-secondary me-1"
                                            onClick={() =>
                                                samePuzzleEvents.forEach(
                                                    (wcaEvent) =>
                                                        updateForeignColorScheme(
                                                            wcaEvent,
                                                        ),
                                                )
                                            }
                                            disabled={generatingScrambles}
                                        >
                                            Propagate to puzzle
                                        </button>
                                    )}
                                    {samePuzzleGroupEvents.length > 0 && (
                                        <button
                                            type="button"
                                            className="btn btn-secondary me-1"
                                            onClick={() =>
                                                samePuzzleGroupEvents.forEach(
                                                    (wcaEvent) =>
                                                        updateForeignColorScheme(
                                                            wcaEvent,
                                                        ),
                                                )
                                            }
                                            disabled={generatingScrambles}
                                        >
                                            Propagate to group
                                        </button>
                                    )}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </th>
            </tr>
        );
    };

    const maybeShowTableTitles = () => {
        if (wcifEvent.rounds.length === 0) {
            return;
        }

        return (
            <tr className="table-light">
                <th scope="col">#</th>
                <th scope="col">Format</th>
                <th scope="col">Scramble Sets</th>
                <th scope="col">Copies</th>
            </tr>
        );
    };

    const maybeShowTableBody = () => {
        if (wcifEvent.rounds.length === 0) {
            return;
        }

        return (
            <tbody>
                {wcifEvent.rounds.map((wcifRound, i) => {
                    const copies = findExtension(wcifRound, copiesExtensionId)
                        ?.data.numCopies as number;

                    return (
                        <tr key={wcifRound.id}>
                            <th scope="row" className="align-middle">
                                {i + 1}
                            </th>
                            <td className="align-middle">
                                <select
                                    className="form-control"
                                    aria-label={`Round ${i + 1} format`}
                                    value={wcifRound.format}
                                    onChange={(evt) =>
                                        handleRoundFormatChange(
                                            wcifRound.id,
                                            evt.target.value,
                                        )
                                    }
                                    disabled={isUiLocked}
                                >
                                    {wcaEvent.format_ids.map((format) => (
                                        <option key={format} value={format}>
                                            {abbreviate(format)}
                                        </option>
                                    ))}
                                </select>
                            </td>
                            <td>
                                <input
                                    className="form-control"
                                    type="number"
                                    aria-label={`Round ${i + 1} scramble sets`}
                                    value={wcifRound.scrambleSetCount}
                                    onChange={(evt) =>
                                        handleRoundScrambleSetCountChange(
                                            wcifRound.id,
                                            Number(evt.target.value),
                                        )
                                    }
                                    min={1}
                                    required
                                    disabled={isUiLocked}
                                />
                            </td>
                            <td>
                                <input
                                    className="form-control"
                                    type="number"
                                    aria-label={`Round ${i + 1} copies`}
                                    value={copies}
                                    onChange={(evt) =>
                                        handleRoundNumCopiesChange(
                                            wcifRound.id,
                                            Number(evt.target.value),
                                        )
                                    }
                                    min={1}
                                    required
                                    disabled={generatingScrambles}
                                />
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        );
    };

    const maybeShowProgressBar = () => {
        let target = scramblingProgressTarget[wcaEvent.id];

        if (wcifEvent.rounds.length === 0 || !generatingScrambles || !target) {
            return null;
        }

        let current = scramblingProgressCurrent[wcaEvent.id] || 0;

        let progress = (current / target) * 100;
        let miniThreshold = 2;

        if (progress === 0) {
            progress = miniThreshold;
        }

        return (
            <ProgressBar
                animated
                variant={progress === 100 ? "success" : "info"}
                now={progress}
                label={
                    progress === 100 || progress < miniThreshold
                        ? ""
                        : `${current} / ${target}`
                }
            />
        );
    };

    return (
        <table
            className="table table-sm shadow rounded overflow-hidden"
            aria-label={wcaEvent.name}
        >
            <thead>
                <tr
                    className={
                        wcifEvent.rounds.length === 0
                            ? "table-dark text-white"
                            : "table-light"
                    }
                >
                    <th className="firstColumn" scope="col" />
                    <th scope="col" className="align-middle secondColumn">
                        <span
                            className={`cubing-icon event-${wcaEvent.id}`}
                            title={wcaEvent.name}
                        />
                    </th>
                    <th className="align-middle lastTwoColumns" scope="col">
                        <h5 className="fw-bold">{wcaEvent.name}</h5>
                        {maybeShowProgressBar()}
                    </th>
                    <th className="lastTwoColumns" scope="col">
                        {wcifEvent.rounds.length > 0 &&
                            solvedPuzzleSvg !== undefined &&
                            scrambledPuzzleSvg !== undefined &&
                            showColorPicker && (
                                <div className="mb-2">
                                    <OverlayTrigger
                                        placement="left"
                                        onToggle={fetchDisplayScramble}
                                        overlay={
                                            <Tooltip className="fit-content">
                                                <SVG
                                                    src={scrambledPuzzleSvg}
                                                    width={200}
                                                    height={200}
                                                />
                                                <p>
                                                    (click small preview to
                                                    edit)
                                                </p>
                                            </Tooltip>
                                        }
                                    >
                                        {({ ref, ...triggerHandler }) => (
                                            <SVG
                                                innerRef={ref}
                                                className={"lastTwoColumns"}
                                                src={solvedPuzzleSvg}
                                                height={50}
                                                onClick={() =>
                                                    setShowColorSchemeConfig(
                                                        !showColorSchemeConfig,
                                                    )
                                                }
                                                {...triggerHandler}
                                            />
                                        )}
                                    </OverlayTrigger>
                                </div>
                            )}
                        <label
                            className="form-label"
                            htmlFor={`${wcaEvent.id}-rounds`}
                        >
                            Rounds
                        </label>
                        <select
                            id={`${wcaEvent.id}-rounds`}
                            className="form-select"
                            value={wcifEvent.rounds.length}
                            onChange={(evt) =>
                                handleNumberOfRoundsChange(
                                    Number(evt.target.value),
                                )
                            }
                            disabled={isUiLocked}
                        >
                            {Array.from(
                                { length: MAX_WCA_ROUNDS + 1 },
                                (_, i) => (
                                    <option key={i} value={i}>
                                        {i}
                                    </option>
                                ),
                            )}
                        </select>
                    </th>
                </tr>
                {maybeShowColorPicker()}
                {maybeShowTableTitles()}
            </thead>
            {maybeShowTableBody()}
            {wcaEvent.is_multiple_blindfolded &&
                wcifEvent.rounds.length > 0 && (
                    <MbldDetail mbldWcifEvent={wcifEvent} />
                )}
            {wcaEvent.is_fewest_moves && wcifEvent.rounds.length > 0 && (
                <FmcTranslationsDetail fmcWcifEvent={wcifEvent} />
            )}
        </table>
    );
};

export default EventPicker;
