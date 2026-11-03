import { Image } from "@napi-rs/canvas";
export interface RenderInput {
    image: Image | null;
    title: string;
    author: string;
    startTime: string;
    endTime: string;
    progress: number;
    color: string;
}
export declare function renderCard(input: RenderInput): Buffer;
