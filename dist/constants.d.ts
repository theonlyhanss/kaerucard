export declare const CARD: {
    readonly width: 3264;
    readonly height: 765;
};
export declare const LAYOUT: {
    readonly cover: {
        readonly x: 90;
        readonly y: 60;
        readonly size: 650;
        readonly radius: 100;
    };
    readonly text: {
        readonly x: 900;
        readonly titleY: 350;
        readonly titleSize: 150;
        readonly authorY: 520;
        readonly authorSize: 110;
    };
    readonly progress: {
        readonly y: 640;
        readonly height: 36;
        readonly spacing: 50;
        readonly timeSize: 84;
        readonly startX: 900;
        readonly endX: 3100;
    };
    readonly icon: {
        readonly size: 120;
        readonly top: 70;
        readonly right: 3174;
    };
    readonly background: {
        readonly blurScale: 4;
        readonly blurPx: 8;
        readonly bleed: 24;
        readonly dim: 0.7;
    };
};
export declare const MAX_TEXT_LENGTH = 15;
export declare const FALLBACK_BACKGROUND = "#2b2d31";
export declare const FALLBACK_COLOR = "#dcdcdc";
/**
 * KaeruLyrics canvas is 4:3. Discord caps large embed images at roughly 400x300 on desktop,
 * so 4:3 fills that box exactly, and mobile just scales it down to the embed width.
 */
export declare const LYRICS: {
    readonly width: 1200;
    readonly height: 900;
    readonly pad: 56;
    readonly header: {
        readonly thumb: 168;
        readonly radius: 34;
        readonly top: 44;
        readonly gap: 32;
        readonly button: 40;
        readonly textEndGap: 88;
        readonly titleSize: 52;
        readonly titleMin: 28;
        readonly subSize: 38;
        readonly subMin: 22;
        readonly textGap: 8;
    };
    readonly body: {
        readonly top: 244;
        readonly bottom: 830;
        readonly anchor: 0.3;
        readonly lineHeight: 1.2;
        readonly gap: 40;
        readonly fade: 0.1;
        readonly maxVisible: 6;
        readonly sideInset: 48;
    };
    readonly footer: {
        readonly size: 28;
        readonly bottom: 36;
    };
    readonly timing: {
        readonly introMinMs: 3000;
        readonly interludeMinMs: 6000;
        readonly msPerChar: 100;
        readonly minLineMs: 2500;
        readonly maxLineMs: 8000;
    };
};
