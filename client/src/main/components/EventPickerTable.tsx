import { chunk } from "lodash";
import { getWcaOrigin } from "../api/wca.oidc";
import EventPicker from "./EventPicker";
import {
    useCompetitionWcif,
    useIsManualGeneration,
    useWcaEvents,
} from "../api/queries.ts";
import { pickWcifEvent } from "../util/wcif.util.ts";
import { useSelector } from "react-redux";
import type { RootState } from "../redux/types.ts";

const EVENTS_PER_LINE = 2;

const EventPickerTable = () => {
    const wcifState = useSelector((state: RootState) => state.wcifSlice);

    const { data: wcif } = useCompetitionWcif();

    const isManualGeneration = useIsManualGeneration();

    const { data: wcaEvents } = useWcaEvents();

    const maybeShowEditWarning = () => {
        if (isManualGeneration || wcif === undefined) {
            return;
        }

        return (
            <div className="row">
                <div className="col-12">
                    <p>
                        Found {wcif.events.length} event
                        {wcif.events.length > 1 ? "s" : ""} for {wcif.name}.
                    </p>
                    <p>
                        You can view and change the rounds over on{" "}
                        <a
                            href={`${getWcaOrigin()}/competitions/${wcif.id}/events/edit`}
                        >
                            {" "}
                            the WCA
                        </a>
                        .{" "}
                        <strong>
                            Refresh this page after making any changes on the
                            WCA website.
                        </strong>
                    </p>
                </div>
            </div>
        );
    };

    if (!wcaEvents) {
        return null;
    }

    const eventChunks = chunk(wcaEvents, EVENTS_PER_LINE);

    return (
        <div className="container-fluid mt-2">
            {maybeShowEditWarning()}
            {eventChunks.map((chunk, i) => {
                return (
                    <div className="row p-0" key={i}>
                        {chunk.map((wcaEvent) => {
                            const wcifEvent = pickWcifEvent(
                                wcif,
                                wcifState,
                                wcaEvent,
                                isManualGeneration,
                            );

                            if (wcifEvent === undefined) {
                                return null;
                            }

                            return (
                                <div className="col-lg-6" key={wcifEvent.id}>
                                    <EventPicker
                                        wcaEvent={wcaEvent}
                                        wcifEvent={wcifEvent}
                                    />
                                </div>
                            );
                        })}
                    </div>
                );
            })}
        </div>
    );
};

export default EventPickerTable;
