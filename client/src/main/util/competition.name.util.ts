export const getDefaultCompetitionName = () => {
    const now = new Date();
    return "Scrambles for " + now.toISOString().split("T")[0];
};
