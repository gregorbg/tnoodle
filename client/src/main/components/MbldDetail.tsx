import { MBLD_DEFAULT, MBLD_MIN } from "../constants/wca.constants";
import { useCallback, useMemo } from "react";
import {
    useBestMbldAttempt,
    useCompetitionWcif,
    useIsGeneratingScrambles,
} from "../api/queries.ts";
import { useDispatch } from "react-redux";
import { setMbldCubes } from "../redux/WcifSlice.ts";
import type { WcifEvent } from "../api/wca.schemas.ts";
import { findExtension, mbldCubesExtensionId } from "../util/extension.util.ts";
import { defaultWcif } from "../util/wcif.util.ts";

interface MbldDetailProps {
    mbldWcifEvent: WcifEvent;
}

const MbldDetail = ({ mbldWcifEvent }: MbldDetailProps) => {
    const generatingScrambles = useIsGeneratingScrambles();

    const { data: wcif = defaultWcif } = useCompetitionWcif();
    const { data: bestMbldAttempt } = useBestMbldAttempt(wcif);

    const mbldCubes = useMemo(() => {
        return (
            findExtension(mbldWcifEvent, mbldCubesExtensionId)?.data
                ?.requestedScrambles ||
            bestMbldAttempt ||
            MBLD_DEFAULT
        );
    }, [mbldWcifEvent, bestMbldAttempt]);

    const dispatch = useDispatch();

    const updateEventMbld = useCallback(
        (mbld: number) => dispatch(setMbldCubes(mbld)),
        [dispatch],
    );

    return (
        <tfoot>
            <tr>
                <th colSpan={3} className="text-end">
                    <label
                        className="col-form-label"
                        htmlFor="mbld-scrambles-amount"
                    >
                        Select the number of scrambles
                    </label>
                </th>
                <td>
                    <input
                        id="mbld-scrambles-amount"
                        className="form-control bg-dark text-white"
                        type="number"
                        value={mbldCubes}
                        onChange={(e) =>
                            updateEventMbld(Number(e.target.value))
                        }
                        min={MBLD_MIN}
                        required
                        disabled={generatingScrambles}
                    />
                </td>
            </tr>
            {!!bestMbldAttempt && mbldCubes < bestMbldAttempt && (
                <tr className="alert alert-warning">
                    <th colSpan={4}>
                        {`You selected ${mbldCubes} cubes for Multi-Blind, but there's a competitor who already tried ${bestMbldAttempt} at a competition. Proceed if you are really certain of it.`}
                    </th>
                </tr>
            )}
        </tfoot>
    );
};

export default MbldDetail;
