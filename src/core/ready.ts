import type { Loader } from '../ui/loader';

/**
 * Feed the loader with real progress: the fonts and the first pictures the page needs.
 * When they are all in, the counter reaches 100 and the loader lets go.
 */
export function trackLoading(loader: Loader, pictures: string[]) {
  const picture = (src: string) =>
    new Promise<void>((done) => {
      const im = new Image();
      im.onload = im.onerror = () => done();
      im.src = src;
    });
  const jobs: Promise<unknown>[] = [
    document.fonts.load('900 1em "Barlow Condensed"'),
    document.fonts.load('500 1em "Space Grotesk"'),
    document.fonts.load('600 1em "Caveat"'),
    ...pictures.map(picture),
  ];
  let got = 0;
  for (const job of jobs) job.catch(() => undefined).then(() => loader.set(++got / jobs.length));
}
