import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { getQueryCompetitionId, setCompetitionId } from "./SidebarSlice.ts";

export interface RoundOverride {
    numCopies: number;
    formatId: string;
    scrambleSetCount: number;
}

export interface EventOverride {
    numRounds: number;
    colorScheme?: Record<string, string>;
    roundOverrides: Record<string, RoundOverride>;
}

export interface WcifState {
    fmcLanguages?: string[];
    mbldCubes?: number;
    eventOverrides: Record<string, EventOverride>;
}

export const getDefaultEventOverrides = (
    competitionId: string | undefined,
): Record<string, EventOverride> => {
    if (competitionId === undefined) {
        return {
            "333": {
                numRounds: 1,
                roundOverrides: {
                    "333-r1": {
                        numCopies: 1,
                        formatId: "a",
                        scrambleSetCount: 1,
                    },
                },
            },
        };
    }

    return {};
};

export const initialState: WcifState = {
    eventOverrides: getDefaultEventOverrides(getQueryCompetitionId()),
};

export const wcifSlice = createSlice({
    name: "wcifSlice",
    initialState,
    reducers: {
        setRoundNumberOfCopies: (
            state,
            action: PayloadAction<{
                eventId: string;
                roundId: string;
                numCopies: number;
            }>,
        ) => {
            state.eventOverrides[action.payload.eventId] = {
                ...state.eventOverrides[action.payload.eventId],
                roundOverrides: {
                    ...state.eventOverrides[action.payload.eventId]
                        ?.roundOverrides,
                    [action.payload.roundId]: {
                        ...state.eventOverrides[action.payload.eventId]
                            ?.roundOverrides?.[action.payload.roundId],
                        numCopies: action.payload.numCopies,
                    },
                },
            };
        },
        setRoundFormatId: (
            state,
            action: PayloadAction<{
                eventId: string;
                roundId: string;
                formatId: string;
            }>,
        ) => {
            state.eventOverrides[action.payload.eventId] = {
                ...state.eventOverrides[action.payload.eventId],
                roundOverrides: {
                    ...state.eventOverrides[action.payload.eventId]
                        ?.roundOverrides,
                    [action.payload.roundId]: {
                        ...state.eventOverrides[action.payload.eventId]
                            ?.roundOverrides?.[action.payload.roundId],
                        formatId: action.payload.formatId,
                    },
                },
            };
        },
        setRoundScrambleSetCount: (
            state,
            action: PayloadAction<{
                eventId: string;
                roundId: string;
                scrambleSetCount: number;
            }>,
        ) => {
            state.eventOverrides[action.payload.eventId] = {
                ...state.eventOverrides[action.payload.eventId],
                roundOverrides: {
                    ...state.eventOverrides[action.payload.eventId]
                        ?.roundOverrides,
                    [action.payload.roundId]: {
                        ...state.eventOverrides[action.payload.eventId]
                            ?.roundOverrides?.[action.payload.roundId],
                        scrambleSetCount: action.payload.scrambleSetCount,
                    },
                },
            };
        },
        setEventNumberOfRounds: (
            state,
            action: PayloadAction<{ eventId: string; numRounds: number }>,
        ) => {
            state.eventOverrides[action.payload.eventId] = {
                ...state.eventOverrides[action.payload.eventId],
                numRounds: action.payload.numRounds,
            };
        },
        setEventColorScheme: (
            state,
            action: PayloadAction<{
                eventId: string;
                colorScheme: Record<string, string>;
            }>,
        ) => {
            state.eventOverrides[action.payload.eventId] = {
                ...state.eventOverrides[action.payload.eventId],
                colorScheme: action.payload.colorScheme,
            };
        },
        setFmcLanguages: (state, action: PayloadAction<string[]>) => {
            state.fmcLanguages = action.payload;
        },
        toggleFmcLanguage: (
            state,
            action: PayloadAction<{ iso: string; include: boolean }>,
        ) => {
            state.fmcLanguages = action.payload.include
                ? [
                      ...new Set([
                          ...(state.fmcLanguages || []),
                          action.payload.iso,
                      ]),
                  ]
                : state.fmcLanguages?.filter(
                      (item) => item !== action.payload.iso,
                  );
        },
        clearFmcLanguages: (state) => {
            state.fmcLanguages = [];
        },
        setMbldCubes: (state, action: PayloadAction<number>) => {
            state.mbldCubes = action.payload;
        },
    },
    // flush all custom overrides upon changing the competition
    extraReducers: (builder) => {
        builder.addCase(setCompetitionId, (state, action) => {
            state.fmcLanguages = undefined;
            state.mbldCubes = undefined;

            state.eventOverrides = getDefaultEventOverrides(action.payload);
        });
    },
});

export const {
    setRoundNumberOfCopies,
    setRoundFormatId,
    setRoundScrambleSetCount,
    setEventNumberOfRounds,
    setEventColorScheme,
    setFmcLanguages,
    toggleFmcLanguage,
    clearFmcLanguages,
    setMbldCubes,
} = wcifSlice.actions;
