import React, { useEffect, useEffectEvent, useMemo, useState } from "react";
import "./Interceptor.css";

interface InterceptorProps {
    error?: Error;
    onClear: () => void;
    messageDurationInSeconds?: number;
}

const Interceptor = ({
    error,
    onClear,
    messageDurationInSeconds = 10,
}: InterceptorProps) => {
    const [expandedError, setExpandedError] = useState<Error>();

    const showMore = useMemo(
        () => expandedError !== null && expandedError === error,
        [error, expandedError],
    );

    const { message, stack: stackTrace } = error || {};

    const onTimeout = useEffectEvent(onClear);

    useEffect(() => {
        if (!message || showMore) {
            return;
        }

        const timer = setTimeout(onTimeout, 1000 * messageDurationInSeconds);

        return () => clearTimeout(timer);
    }, [message, showMore, messageDurationInSeconds]);

    if (!message) {
        return null;
    }

    return (
        <div className="container-fluid">
            <div className="row">
                <div className="col-12 alert alert-danger">
                    <p>
                        {message}
                        <button
                            type="button"
                            className="close"
                            data-dismiss="modal"
                            aria-label="Close"
                            onClick={onClear}
                        >
                            <span aria-hidden="true">&times;</span>
                        </button>
                    </p>
                    {stackTrace &&
                        (showMore ? (
                            <textarea
                                className="form-control"
                                value={stackTrace}
                                rows={10}
                                disabled
                            />
                        ) : (
                            <p className="text-end">
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={() => setExpandedError(error)}
                                >
                                    Show more
                                </button>
                            </p>
                        ))}
                </div>
            </div>
        </div>
    );
};

export default Interceptor;
