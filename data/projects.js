

const PROJECTS = [
  {
    id: "dev-control",
    title: "Dev Control",
    status: "",
    description:
      "An Android developer utility for managing and controlling developer-focused device settings, built for a clean and practical workflow.",
    features: [
      "Built with Kotlin & Jetpack Compose",
      "Developer-focused controls for physical Android devices",
      "Makes on-device debugging easier and faster",
      "Published on Google Play with positive feedback for ease of use",
    ],
    links: {
      playStore:
        "https://play.google.com/store/apps/details?id=com.devcontrol.android&hl=en_IN",
      // GitHub link intentionally omitted.
      youtube: null, // Add the verified Dev Control demo-video URL when available.
    },
    fallbackLink:
      "https://play.google.com/store/apps/details?id=com.devcontrol.android&hl=en_IN",
    showPlayBadge: true,
  },

  {
    id: "click-buddy",
    title: "Click Buddy",
    status: "Currently in 14 days testing",
    description:
      "A hands-free Android camera companion for timed, repeat photo capture.",
    features: [
      "Set a countdown timer before taking photos.",
      "Choose the number of photos to capture.",
      "Automatically tap the camera's shutter using Accessibility Service.",
      "Capture multiple photos at regular intervals without needing another person.",
    ],
    links: {
      playStore: null,
      // GitHub link intentionally omitted.
      youtube: "https://youtube.com/shorts/SuwVHZ5W1VQ",
    },
    fallbackLink: "https://youtube.com/shorts/SuwVHZ5W1VQ",
    showPlayBadge: true,
  },

  {
    id: "fruit-game",
    title: "Fruit Cutter Game",
    status: "",
    description:
      "A fruit-cutting game playable with traditional touch controls or immersive AR gameplay using real-time hand gestures.",
    features: [
      "Play using traditional touch controls",
      "Slice fruits using real-time hand gestures in AR mode",
      "Track hand movements using Google MediaPipe",
      "Challenge yourself with increasing speed and bombs",
      "Save and track your highest scores locally",
    ],
    mediaHeight: 400, // screenshot box height in px (default 580); wide screenshots look best shorter
    links: {
      playStore:
        "https://play.google.com/store/apps/details?id=gupta.abhishek.googlemediapipe",
      youtube: "https://youtu.be/xSQG292tops",
    },
    fallbackLink: "https://github.com/androidwithabhishek",
    showPlayBadge: true,
  },

  {
    id: "image-search-app",
    title: "Imagelary",
    status: "Available on GitHub",
    description:
      "An Android image search app. The full source code is available on GitHub.",
    features: [
      "Search and browse images",
      "Load image search results",
      "View images in detail with pinch-to-zoom functionality",
      "Download images in different available resolutions and qualities",
      "Like and save your favorite images for quick access later",
    ],
    links: {
      playStore: null,
      github: "https://github.com/androidwithabhishek/Image-Search-App",
      youtube: "https://www.youtube.com/shorts/uH1OSe9AuCA",
    },
    fallbackLink: "https://github.com/androidwithabhishek/Image-Search-App",
    showPlayBadge: false,
  },

  {
    id: "weather-app",
    title: "Weather App",
    status: "Available on GitHub",
    description:
      "Weather forecasts with real-time updates, city suggestions, and cloud-synced profiles. Built with Kotlin and Jetpack Compose.",
    features: [
      "Search cities with live autocomplete suggestions",
      "View real-time weather conditions and hourly forecasts",
      "Check Air Quality Index (AQI) for searched cities",
      "Save favorite cities for quick access",
      "Sign up and log in using email or Google Sign-In",
      "Manage user profiles with cloud-synced profile pictures",
    ],
    links: {
      playStore: null,
      github: "https://github.com/androidwithabhishek/Weather-App",
      youtube: "https://youtube.com/shorts/vE7cZl4yLxQ",
    },
    fallbackLink: "https://github.com/androidwithabhishek/Weather-App",
    showPlayBadge: false,
  },

  {
    id: "trovix-app",
    title: "Trovix",
    status: "",
    description:
      "An Android game discovery and search app for exploring trending and popular titles, checking ratings and details, and saving favorites.",
    features: [
      "Built with Kotlin Multiplatform for Android, iOS, Desktop, and Web",
      "Discover top-rated and trending games",
      "Search games by name using the RAWG API",
      "Explore game details, ratings, genres, and platforms",
      "Save and manage favourite games locally",
    ],
    links: {
      playStore: null,
      youtube: "https://youtube.com/shorts/3RTFjRmtd3I",
    },
    fallbackLink: "https://youtube.com/shorts/3RTFjRmtd3I",
    showPlayBadge: false,
  },
];
