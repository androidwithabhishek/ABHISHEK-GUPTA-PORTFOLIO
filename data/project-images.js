/**
 * data/project-images.js — the screenshots of each project (images only).
 *
 * Where the files live:  assets/images/projects/<project id>/
 * Order here = order in the swipe carousel.
 *
 * To add a screenshot:
 *   1) copy the file into  assets/images/projects/<project id>/
 *   2) add its file name to that project's list below
 *
 * New project?  Add a line:   "my-new-app": ["1.jpeg", "2.jpeg"],
 * (the key must be the same as the project's id in data/projects.js)
 *
 * File names are case-sensitive on GitHub Pages: "ias1.jpeg" is not "IAS1.JPEG".
 */

const PROJECT_IMAGES_BASE = "assets/images/projects";

const PROJECT_IMAGES = {
  "dev-control": ["dv1.jpeg", "dv2.jpeg", "dv3.jpeg"],

  "click-buddy": [
    "cb1.jpeg",
    "cb2.jpeg",
    "cb3.jpeg",
    "assets/videos/click_buddy_app_screen_recording/ABHISHEK GUPTA CLICK BUDDY APP.mp4",
  ],

  "fruit-game": [
    "fg1.jpeg",
    "fg2.jpeg",
    [
      "assets/videos/fruit_cutter_game_screen_recoding/ABHISHEK GUPTA FRUIT GAME VID1 .mp4",
      "assets/videos/fruit_cutter_game_screen_recoding/ABHISHEK GUPTA FRUIT GAME VID2 .mp4",
    ],
  ],

  "image-search-app": [
    "im1.png",
    "im2.png",
    "im4.png",
    "im5.png",
    "im6.png",
    "im7.png",
    "im8.png",
    "im9.png",
    "assets/videos/image_app_screen_recoding/ABHISHEK GUPTA IAMGE APP .mp4",
  ],
  "game-search-app": ["fir.jpg", "sec.jpg", "thir.jpg", "four.jpg", "fiv.jpg"],

  "weather-app": [
    "wa1.png",
    "waex3.png",
    "wa2.png",
    "waex1.png",
    "wa3.png",
    "waex2.png",
    "wa5.png",
    "wa6.png",
    "wa8.png",
    "wa7.png",
    "assets/videos/weather_app_screen_recording/ABHISHEK GUPTA WEATHER APP .mp4",
  ],
};
