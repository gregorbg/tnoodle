import { chunk } from "lodash";
import { getWcaOrigin } from "../api/wca.oidc";
import EventPicker from "./EventPicker";
import {
    useCompetitionWcif,
    useCompiledWcif,
    useIsManualGeneration,
    useWcaEvents,
} from "../api/queries.ts";
import { generateWcifEvent } from "../util/wcif.util.ts";

const EVENTS_PER_LINE = 2;

const EventPickerTable = () => {
    const { data: wcif } = useCompetitionWcif();

    const isManualGeneration = useIsManualGeneration();

    const { data: wcaEvents = [] } = useWcaEvents();

    const compiledWcif = useCompiledWcif();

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

    // This filters events to show only those in the competition.
    // If we haven't selected a competition (manual generation), show all events.
    const filteredEvents = wcaEvents.filter(
        (wcaEvent) =>
            isManualGeneration ||
            compiledWcif.events.some((item) => item.id === wcaEvent.id),
    );

    const eventChunks = chunk(filteredEvents, EVENTS_PER_LINE);

    return (
        <div className="container-fluid mt-2">
            {maybeShowEditWarning()}
            {eventChunks.map((chunk, i) => {
                return (
                    <div className="row p-0" key={i}>
                        {chunk.map((wcaEvent) => {
                            const wcifEvent = compiledWcif.events.find(
                                (item) => item.id === wcaEvent.id,
                            ) || generateWcifEvent(wcaEvent);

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
