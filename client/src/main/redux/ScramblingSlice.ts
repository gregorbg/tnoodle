import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { getDefaultCompetitionName } from "../util/competition.name.util.ts";

interface ScramblingState {
    folderName: string;
    password: string;
    scramblingProgressCurrent: Record<string, number>;
    scramblingProgressTarget: Record<string, number>;
}

export const initialState: ScramblingState = {
    folderName: getDefaultCompetitionName(),
    password: "",
    scramblingProgressCurrent: {},
    scramblingProgressTarget: {},
};

export const scramblingSlice = createSlice({
    name: "scramblingSlice",
    initialState,
    reducers: {
        setFolderName: (state, action: PayloadAction<string>) => {
            state.folderName = action.payload;
        },
        setPassword: (state, action: PayloadAction<string>) => {
            state.password = action.payload;
        },
        resetScramblingProgressCurrent: (state) => {
            state.scramblingProgressCurrent = {};
        },
        setScramblingProgressCurrentEvent: (
            state,
            action: PayloadAction<string>,
        ) => {
            state.scramblingProgressCurrent[action.payload] =
                (state.scramblingProgressCurrent[action.payload] || 0) + 1;
        },
        setScramblingProgressTarget: (
            state,
            action: PayloadAction<Record<string, number>>,
        ) => {
            state.scramblingProgressTarget = action.payload;
        },
    },
});

export const {
    setFolderName,
    setPassword,
    resetScramblingProgressCurrent,
    setScramblingProgressCurrentEvent,
    setScramblingProgressTarget,
} = scramblingSlice.actions;
