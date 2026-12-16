export const getQueryParameter = (name: string) => {
    const params = new URLSearchParams(window.location.search);
    return params.get(name);
};

export const hasQueryParameter = (name: string) => {
    const params = new URLSearchParams(window.location.search);
    return params.has(name);
};

export const setQueryParameter = (name: string, value: string | number) => {
    const searchParams = new URLSearchParams(window.location.search);
    searchParams.set(name, "" + value);

    updateUrl(searchParams);
};

export const deleteParameter = (...names: string[]) => {
    const searchParams = new URLSearchParams(window.location.search);
    names.forEach((name) => searchParams.delete(name));

    updateUrl(searchParams);
};

const updateUrl = (searchParams: URLSearchParams) => {
    const currentLocationWithoutQuery = window.location.href.split("?")[0];
    const url = currentLocationWithoutQuery + "?" + searchParams.toString();

    window.history.pushState(null, "", url);
};
