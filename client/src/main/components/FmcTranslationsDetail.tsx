import { chunk } from "lodash";
import React, { useCallback, useState } from "react";
import { defaultWcif } from "../util/wcif.util";
import { useQuery } from "@tanstack/react-query";
import { useTNoodleApi, useTNoodleQueries } from "../api/client.ts";
import {
    getSuggestedFmcTranslationsKey,
    useCompetitionWcif,
    useIsGeneratingScrambles,
} from "../api/queries.ts";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "../redux/types.ts";
import {
    clearFmcLanguages,
    setFmcLanguages,
    toggleFmcLanguage,
} from "../redux/WcifSlice.ts";

const TRANSLATIONS_PER_LINE = 3;

const FmcTranslationsDetail = () => {
    const generatingScrambles = useIsGeneratingScrambles();

    const { data: wcif = defaultWcif } = useCompetitionWcif();

    const tnoodleQueries = useTNoodleQueries();
    const { data: availableTranslations } = useQuery(
        tnoodleQueries.getFmcSheetLanguagesOptions(),
    );

    const tnoodleApiClient = useTNoodleApi();

    const { data: suggestedFmcTranslations } = useQuery({
        queryKey: getSuggestedFmcTranslationsKey(wcif.persons),
        queryFn: (options) =>
            tnoodleApiClient.calculateSuggestedFmcTranslations(
                { body: wcif.persons },
                options,
            ),
    });

    const allTranslationCodes =
        availableTranslations?.map((it) => it.code) ?? [];
    const suggestedTranslationCodes = suggestedFmcTranslations ?? [];

    const [showTranslations, setShowTranslations] = useState(false);

    const selectedTranslations = useSelector(
        (state: RootState) => state.wcifSlice.fmcLanguages,
    );

    const dispatch = useDispatch();

    const updateEventSelectedTranslations = useCallback(
        (selectedTranslations: string[]) =>
            dispatch(setFmcLanguages(selectedTranslations)),
        [dispatch],
    );

    const handleTranslation = useCallback((iso: string, isChecked: boolean) => {
        dispatch(toggleFmcLanguage({ iso, include: isChecked }));
    }, [dispatch]);

    const handleSelectAllTranslations = () =>
        updateEventSelectedTranslations(allTranslationCodes);

    const selectNoneTranslation = useCallback(
        () => dispatch(clearFmcLanguages()),
        [dispatch],
    );

    const selectSuggestedTranslations = () =>
        updateEventSelectedTranslations(suggestedTranslationCodes);

    const translationsDetail = () => {
        if (availableTranslations === undefined) {
            return;
        }

        let translationsChunks = chunk(
            availableTranslations,
            TRANSLATIONS_PER_LINE,
        );

        return translationsChunks.map((translationsChunk, i) => (
            <tr key={`row-${i}`}>
                {translationsChunk.map((translation, j) => {
                    let checkboxId = `fmc-${translation.code}`;

                    let translationStatus = selectedTranslations.includes(
                        translation.code,
                    );

                    return (
                        <React.Fragment key={translation.code}>
                            <th>
                                <label
                                    className="form-label text-capitalize"
                                    htmlFor={checkboxId}
                                >
                                    {translation.name}
                                </label>
                            </th>
                            <th>
                                <input
                                    disabled={generatingScrambles}
                                    type="checkbox"
                                    id={checkboxId}
                                    checked={translationStatus}
                                    onChange={(e) =>
                                        handleTranslation(
                                            translation.code,
                                            e.target.checked,
                                        )
                                    }
                                />
                            </th>
                            {j < TRANSLATIONS_PER_LINE - 1 && <th />}
                        </React.Fragment>
                    );
                })}
            </tr>
        ));
    };

    return (
        <tfoot>
            <tr>
                <th colSpan={4} className="text-center">
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => setShowTranslations(!showTranslations)}
                    >
                        Translations
                    </button>
                </th>
            </tr>
            {showTranslations && (
                <>
                    <tr>
                        <th colSpan={4}>
                            <div className="btn-group">
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={handleSelectAllTranslations}
                                    disabled={generatingScrambles}
                                >
                                    Select All
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={selectNoneTranslation}
                                    disabled={generatingScrambles}
                                >
                                    Select None
                                </button>
                                {suggestedTranslationCodes.length > 0 && (
                                    <button
                                        type="button"
                                        className="btn btn-primary"
                                        onClick={selectSuggestedTranslations}
                                        title="This selection is based on competitor's nationalities."
                                        disabled={generatingScrambles}
                                    >
                                        Select Suggested
                                    </button>
                                )}
                            </div>
                        </th>
                    </tr>
                    <tr>
                        <th colSpan={4} className="text-center">
                            <table className="table table-hover">
                                <tbody>{translationsDetail()}</tbody>
                            </table>
                        </th>
                    </tr>
                </>
            )}
        </tfoot>
    );
};

export default FmcTranslationsDetail;
