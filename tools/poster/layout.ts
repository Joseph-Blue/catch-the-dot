// Marks on a 1920-unit wide artboard. Scale is measured relative to the
// widescreen lens, so a new height never stretches the cast or the type.
export const wide={
 height:1080,heroX:1920*.74,heroY:1080*.355,zoom:1,
 titleX:474,titleY:540,
};
export const classic={
 height:1440,heroX:1398,heroY:619,zoom:1.08,
 titleX:491,titleY:526,
};
export type Layout=typeof wide;
