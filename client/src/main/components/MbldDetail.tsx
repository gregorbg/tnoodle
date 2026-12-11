import { MBLD_MIN } from "../constants/wca.constants";
import { defaultWcif } from "../util/wcif.util";
import { useCallback } from "react";
import { useTNoodleApi } from "../api/client.ts";
import { useQuery } from "@tanstack/react-query";
import {
    getBestMbldAttemptKey,
    useCompetitionWcif,
    useIsGeneratingScrambles,
} from "../api/queries.ts";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "../redux/types.ts";
import { setMbldCubes } from "../redux/WcifSlice.ts";

const MbldDetail = () => {
    const generatingScrambles = useIsGeneratingScrambles();

    const { data: wcif = defaultWcif } = useCompetitionWcif();

    const tnoodleApiClient = useTNoodleApi();

    const { data: bestMbldAttempt } = useQuery({
        queryKey: getBestMbldAttemptKey(wcif.persons),
        queryFn: (options) =>
            tnoodleApiClient.calculateMbldBest({ body: wcif.persons }, options),
        select: (data) => data?.attempted,
    });

    const mbldCubes = useSelector(
        (state: RootState) => state.wcifSlice.mbldCubes,
    );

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
