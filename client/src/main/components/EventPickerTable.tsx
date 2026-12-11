import { chunk } from "lodash";
import { getWcaOrigin } from "../api/wca.oidc";
import EventPicker from "./EventPicker";
import { useTNoodleQueries } from "../api/client.ts";
import { useQuery } from "@tanstack/react-query";
import { useCompiledWcif, useIsManualGeneration } from "../api/queries.ts";

const EVENTS_PER_LINE = 2;

const EventPickerTable = () => {
    const wcif = useCompiledWcif();

    const isManualGeneration = useIsManualGeneration();

    const tnoodleQueries = useTNoodleQueries();
    const { data: wcaEvents } = useQuery(tnoodleQueries.getWcaEventsOptions());

    const maybeShowEditWarning = () => {
        if (isManualGeneration) {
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

    const eventChunks = chunk(wcif.events, EVENTS_PER_LINE);

    return (
        <div className="container-fluid mt-2">
            {maybeShowEditWarning()}
            {eventChunks.map((chunk, i) => {
                return (
                    <div className="row p-0" key={i}>
                        {chunk.map((wcifEvent) => {
                            const wcaEvent =
                                wcaEvents.find(
                                    (item) => item.id === wcifEvent.id,
                                );

                            if (wcaEvent === undefined) {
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
