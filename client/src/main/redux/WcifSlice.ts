import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { FMC_LANGUAGE_DEFAULT, MBLD_DEFAULT } from "../constants/wca.constants.ts";

interface WcifState {
    fmcLanguages: string[];
    mbldCubes: number;
}

export const initialState: WcifState = {
    fmcLanguages: [FMC_LANGUAGE_DEFAULT],
    mbldCubes: MBLD_DEFAULT,
};

export const wcifSlice = createSlice({
    name: "wcifSlice",
    initialState,
    reducers: {
        setFmcLanguages: (state, action: PayloadAction<string[]>) => {
            state.fmcLanguages = action.payload;
        },
        toggleFmcLanguage: (state, action: PayloadAction<{ iso: string, include: boolean }>) => {
            state.fmcLanguages = action.payload.include
                ? [...new Set([...state.fmcLanguages, action.payload.iso])]
                : state.fmcLanguages.filter(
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
});

export const {
    setFmcLanguages,
    toggleFmcLanguage,
    clearFmcLanguages,
    setMbldCubes,
} = wcifSlice.actions;
