import type { Extendable, Extension } from "../model/Extension";
import { isEqual } from "lodash";

export const copiesExtensionId =
    "org.worldcubeassociation.tnoodle.SheetCopyCount";
export const colorSchemeExtensionId =
    "org.worldcubeassociation.tnoodle.ColorScheme";
export const frontendStatusExtensionId =
    "org.worldcubeassociation.tnoodle.CompetitionStatus";
export const fmcTranslationsExtensionId =
    "org.worldcubeassociation.tnoodle.FmcLanguages";
export const mbldCubesExtensionId =
    "org.worldcubeassociation.tnoodle.MultiScrambleCount";

export interface FrontendVersionInfo {
    isStaging: boolean;
    isManual: boolean;
    isSignedBuild: boolean;
    isAllowedVersion: boolean;
}

export type CopiesExtension = Extension<
    typeof copiesExtensionId,
    { numCopies: number }
>;

export type ColorSchemeExtension = Extension<
    typeof colorSchemeExtensionId,
    { colorScheme: Record<string, string> }
>;

export type FrontendStatusExtension = Extension<
    typeof frontendStatusExtensionId,
    FrontendVersionInfo
>;

export type FmcTranslationsExtension = Extension<
    typeof fmcTranslationsExtensionId,
    { languageTags: string[] }
>;

export type MbldCubesExtension = Extension<
    typeof mbldCubesExtensionId,
    { requestedScrambles: number }
>;

export type KnownExtension =
    | CopiesExtension
    | ColorSchemeExtension
    | FrontendStatusExtension
    | FmcTranslationsExtension
    | MbldCubesExtension;

export type KnownExtensionId = KnownExtension["id"];

export type ExtensionById<TId extends KnownExtensionId> = Extract<
    KnownExtension,
    { id: TId }
>;

export const buildCopiesExtension = (numCopies: number): CopiesExtension => {
    return {
        id: copiesExtensionId,
        specUrl: "",
        data: {
            numCopies,
        },
    };
};

export const buildFmcExtension = (
    selectedTranslations: string[],
): FmcTranslationsExtension => {
    return {
        id: fmcTranslationsExtensionId,
        specUrl: "",
        data: { languageTags: selectedTranslations },
    };
};

export const buildMbldExtension = (
    scramblesCount: number,
): MbldCubesExtension => {
    return {
        id: mbldCubesExtensionId,
        specUrl: "",
        data: {
            requestedScrambles: scramblesCount,
        },
    };
};

export const buildColorSchemeExtension = (
    colorScheme: Record<string, string>,
): ColorSchemeExtension => {
    return {
        id: colorSchemeExtensionId,
        specUrl: "",
        data: { colorScheme },
    };
};

export const buildFrontendStatusExtension = (
    frontendVersionInfo: FrontendVersionInfo,
): FrontendStatusExtension => {
    return {
        id: frontendStatusExtensionId,
        specUrl: "",
        data: frontendVersionInfo,
    };
};

export const findExtension = <
    T extends Extendable,
    TId extends KnownExtensionId,
>(
    extendable: T,
    extensionId: TId,
) =>
    extendable.extensions.find(
        (ext): ext is ExtensionById<TId> => ext.id === extensionId,
    );

export const removeExtension = <
    T extends Extendable,
    TId extends KnownExtensionId,
>(
    extendable: T,
    extensionId: TId,
) => {
    return {
        ...extendable,
        extensions: [
            ...extendable.extensions.filter((it) => it.id !== extensionId),
        ],
    };
};

export const upsertExtension = <T extends Extendable>(
    extendable: T,
    extension: KnownExtension,
) => {
    const withoutExtension = removeExtension(extendable, extension.id);

    return {
        ...withoutExtension,
        extensions: [...withoutExtension.extensions, extension],
    };
};

export const setExtensionLazily = <
    T extends Extendable,
    TId extends KnownExtensionId,
>(
    extendable: T,
    extensionId: TId,
    buildExtension: () => ExtensionById<TId> | null | undefined,
) => {
    const oldExtension = findExtension(extendable, extensionId);
    const newExtension = buildExtension();

    // null means that we should delete the extension.
    if (newExtension === null || newExtension === undefined) {
        // is there is an extension that we _can_ delete in the first place?
        if (oldExtension !== undefined) {
            return removeExtension(extendable, extensionId);
        }
    } else {
        const extensionDataEqual = isEqual(
            oldExtension?.data,
            newExtension.data,
        );

        // did the extension data update?
        if (!extensionDataEqual) {
            return upsertExtension(extendable, newExtension);
        }
    }

    return extendable;
};
