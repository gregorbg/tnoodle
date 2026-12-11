import {
    useTNoodleVersionInfo,
    useVersionStatus,
    useWcaVersionInfo,
} from "../api/queries.ts";

const VersionInfo = () => {
    const { data: tnoodleVersionInfo } = useTNoodleVersionInfo();
    const { data: wcaVersionInfo } = useWcaVersionInfo();

    const { runningVersion, signatureValid, versionAllowed } =
        useVersionStatus();

    // We cannot analyze TNoodle version here. We do not bother the user.
    if (!tnoodleVersionInfo || !wcaVersionInfo) {
        return null;
    }

    // Running version is not the most recent release
    if (runningVersion !== wcaVersionInfo.current.name) {
        // Running version is allowed, but not the latest.
        if (versionAllowed) {
            return (
                <div className="alert alert-info m-0" role="alert">
                    You are running {runningVersion}, which is still allowed,
                    but you should upgrade to {wcaVersionInfo.current.name}{" "}
                    available <a href={wcaVersionInfo.current.download}>here</a>{" "}
                    as soon as possible.
                </div>
            );
        }

        return (
            <div className="alert alert-danger m-0" role="alert">
                You are running {runningVersion}, which is not allowed. Do not
                use scrambles generated in any official competition and consider
                downloading the latest version{" "}
                <a href={wcaVersionInfo.current.download}>here</a>.
            </div>
        );
    }

    // Generated version is not an officially signed jar
    if (!signatureValid) {
        return (
            <div className="alert alert-danger m-0" role="alert">
                You are running an unsigned TNoodle release. Do not use
                scrambles generated in any official competition and consider
                downloading the official program{" "}
                <a href={wcaVersionInfo.current.download}>here</a>
            </div>
        );
    }

    return null;
};

export default VersionInfo;
