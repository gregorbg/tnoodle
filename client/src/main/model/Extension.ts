export interface Extendable {
    extensions: Extension[];
}

export interface Extension<TId extends string = string, TData = unknown> {
    id: TId;
    specUrl: string;
    data: TData;
}
