import { configureStore } from "@reduxjs/toolkit";
import { sidebarSlice } from "./SidebarSlice.ts";
import { scramblingSlice } from "./ScramblingSlice.ts";
import { wcifSlice } from "./WcifSlice.ts";

export const createStore = () =>
    configureStore({
        reducer: {
            sidebarSlice: sidebarSlice.reducer,
            scramblingSlice: scramblingSlice.reducer,
            wcifSlice: wcifSlice.reducer,
        },
    });

const store = createStore();

export default store;
