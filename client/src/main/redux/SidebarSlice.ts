import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { getQueryParameter } from "../util/query.param.util.ts";
import { isUsingStaging } from "../api/wca.oidc.ts";

interface SidebarState {
    competitionId?: string;
    showColorPicker: boolean;
    isUsingStaging: boolean;
}

export const initialState: SidebarState = {
    competitionId: getQueryParameter("competitionId") ?? undefined,
    showColorPicker: true,
    isUsingStaging: isUsingStaging(),
};

export const sidebarSlice = createSlice({
    name: "sidebarSlice",
    initialState,
    reducers: {
        setCompetitionId: (
            state,
            action: PayloadAction<string | undefined>,
        ) => {
            state.competitionId = action.payload;
        },
        setShowColorPicker: (state, action: PayloadAction<boolean>) => {
            state.showColorPicker = action.payload;
        },
        setIsUsingStaging: (state, action: PayloadAction<boolean>) => {
            state.isUsingStaging = action.payload;
        },
    },
});

export const {
    setCompetitionId,
    setShowColorPicker,
    setIsUsingStaging,
} = sidebarSlice.actions;
