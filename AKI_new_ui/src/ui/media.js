/** Product demo video (YouTube) — shared by the hero "Watch Demo" dialog and
 *  the Data Analytics Pipeline card on the home page. */
export const DEMO_VIDEO_ID = 'ESlLomejoMY';

export const demoEmbedUrl = (id = DEMO_VIDEO_ID) =>
  `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;

export const demoPosterUrl = (id = DEMO_VIDEO_ID) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
