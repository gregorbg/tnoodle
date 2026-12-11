import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface WcifState {
    fmcLanguages: string[];
    mbldCubes: number;
}

export const initialState: WcifState = {
    fmcLanguages: [],
    mbldCubes: 0,
};

export const wcifSlice = createSlice({
    name: "wcifSlice",
    initialState,
    reducers: {
        setMbldCubes: (state, action: PayloadAction<number>) => {
            state.mbldCubes = action.payload;
        },
    },
});

export const {
    setMbldCubes,
} = wcifSlice.actions;
