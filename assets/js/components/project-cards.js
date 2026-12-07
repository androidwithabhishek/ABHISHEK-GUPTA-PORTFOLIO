/**
 * project-cards.js — turns the data in data/projects.js into cards on the page.
 * Cards with screenshots get a swipe carousel (see carousel.js).
 */

class ProjectCards {
  /**
   * Draws every project from data/projects.js into the container
   */
  static render(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = "";
    PROJECTS.forEach((project) => {
      container.appendChild(ProjectCards.createCard(project));
    });
  }

  /**
   * Builds one project card: media (screenshots) + text + link badges
   */
  static createCard(project) {
    const card = document.createElement("article");
    card.className =
      "project-card" + (project.testingStatus ? " project-card--testing" : "");

    // --- Media section ---
    const images = ProjectCards.imagePaths(project);
    const primaryLink =
      project.links.playStore ||
      project.links.github ||
      project.fallbackLink ||
      "#";
    let mediaHTML = "";

    if (images.length > 0) {
      // Local screenshots carousel — one image at a time, like an Instagram post.
      // Optional per-project look: landscapeBg (colour behind wide images), mediaHeight (px)
      const mediaVars = [
        project.landscapeBg ? `--landscape-bg: ${project.landscapeBg}` : "",
        project.mediaHeight ? `--media-height: ${project.mediaHeight}px` : "",
      ]
        .filter(Boolean)
        .join("; ");
      const slidesHTML = images
        .map((src, index) => {
          const yt = ProjectCards.youtubeEmbedInfo(src);
          if (yt) {
            return `<div class="screenshots-video-slide${yt.isShort ? "" : " is-landscape"}">
                <iframe
                  class="screenshots-youtube${yt.isShort ? " screenshots-youtube--short" : ""}"
                  src="${yt.embedUrl}"
                  title="${project.title} demo video"
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerpolicy="strict-origin-when-cross-origin"
                  allowfullscreen></iframe>
              </div>`;
          }
          const videoClips = Array.isArray(src)
            ? src
            : ProjectCards.isVideoPath(src)
              ? [src]
              : null;
          if (videoClips) {
            const isPlaylist = videoClips.length > 1;
            const videosHTML = videoClips
              .map(
                (clipSrc, clipIndex) =>
                  `<video class="screenshots-video" src="${clipSrc}"${isPlaylist ? "" : " controls"} playsinline preload="${clipIndex === 0 ? "metadata" : "none"}" aria-label="${project.title} screen recording${isPlaylist ? ` part ${clipIndex + 1}` : ""}"${clipIndex > 0 ? " hidden" : ""}></video>`,
              )
              .join("");
            if (isPlaylist) {
              return `<div class="screenshots-video-slide screenshots-video-slide--playlist">
                  <div class="screenshots-video-stage">
                    ${videosHTML}
                    <button class="video-play-overlay" type="button" aria-label="Play ${project.title} screen recording">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="8,5 19,12 8,19" /></svg>
                    </button>
                    <div class="unified-video-controls" aria-label="Video player controls">
                      <button class="uvc-btn uvc-play" type="button" aria-label="Play">
                        <svg class="uvc-icon-play" viewBox="0 0 24 24" aria-hidden="true"><polygon points="6,4 20,12 6,20" /></svg>
                        <svg class="uvc-icon-pause" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
                      </button>
                      <span class="uvc-time">0:00 / 0:00</span>
                      <input class="uvc-seek" type="range" min="0" max="100" step="0.1" value="0" aria-label="Seek video">
                      <button class="uvc-btn uvc-mute" type="button" aria-label="Mute">
                        <svg class="uvc-icon-vol" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5Zm4.5 3.5a5 5 0 0 1 0 7m2.8-9.8a9 9 0 0 1 0 12.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                        <svg class="uvc-icon-muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5Zm10 4-6 6m0-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                      </button>
                      <button class="uvc-btn uvc-fullscreen" type="button" aria-label="Fullscreen">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
                      </button>
                    </div>
                  </div>
                </div>`;
            }
            return `<div class="screenshots-video-slide">
                ${videosHTML}
                <button class="video-play-overlay" type="button" aria-label="Play ${project.title} screen recording">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="8,5 19,12 8,19" /></svg>
                </button>
              </div>`;
          }
          return `<img src="${src}" alt="${project.title} screenshot ${index + 1} of ${images.length}" loading="lazy">`;
        })
        .join("");
      const hasMultipleScreenshots = images.length > 1;
      const carouselControls = hasMultipleScreenshots
        ? `
                <button class="carousel-control carousel-control--previous" type="button" data-carousel-action="previous" aria-label="Previous slide" hidden>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7" /></svg>
                </button>
                <button class="carousel-control carousel-control--next" type="button" data-carousel-action="next" aria-label="Next slide">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 5 7 7-7 7" /></svg>
                </button>`
        : "";
      const carouselIndicators = hasMultipleScreenshots
        ? `
                <div class="carousel-indicators" aria-label="Screenshot navigation">
                    ${images.map((src, index) => `<button class="carousel-dot${index === 0 ? " is-active" : ""}" type="button" data-carousel-index="${index}" aria-label="Show ${ProjectCards.isVideoMedia(src) ? "video" : `screenshot ${index + 1}`}"${index === 0 ? ' aria-current="true"' : ""}></button>`).join("")}
                </div>`
        : "";
      mediaHTML = `
                <div class="project-card__media project-card__media--carousel" data-carousel${mediaVars ? ` style="${mediaVars}"` : ""}>
                    <div class="screenshots-viewport"><div class="screenshots-track">${slidesHTML}</div></div>
                    ${carouselControls}
                    ${carouselIndicators}
                    ${project.showPlayBadge ? ProjectCards.playBadgeHTML() : ""}
                    ${project.testingStatus ? `<span class="status-pill">${project.testingStatus}</span>` : ""}
                </div>`;
    } else if (project.imageUrl) {
      // Remote single image
      mediaHTML = `
                <a class="project-card__media" href="${primaryLink}" target="_blank" rel="noopener">
                    <img src="${project.imageUrl}" alt="${project.title}" loading="lazy"
                         style="object-fit: contain !important; object-position: center !important;">
                    ${project.showPlayBadge ? ProjectCards.playBadgeHTML() : ""}
                    ${project.testingStatus ? `<span class="status-pill">${project.testingStatus}</span>` : ""}
                </a>`;
    } else {
      // No image — show fallback link
      const linkHTML = project.fallbackLink
        ? `<a href="${project.fallbackLink}" target="_blank" rel="noopener">🔗 View on web →</a>`
        : `<span>Screenshots coming soon</span>`;
      mediaHTML = `
                <a class="project-card__media" href="${primaryLink}" target="_blank" rel="noopener">
                    <div class="card-no-image">
                        <div class="placeholder-icon">📱</div>
                        <span>No screenshots yet</span>
                        ${linkHTML}
                    </div>
                </a>`;
    }

    // --- Features list ---
    const featuresHTML = project.features.map((f) => `<li>${f}</li>`).join("");

    // --- Status badge (hide "Available on GitHub") ---
    const statusHTML = project.status && project.status !== "Available on GitHub"
      ? `<span class="project-card__status">${project.status}</span>`
      : "";

    // --- Badge links (Play Store only at bottom) ---
    let badgesHTML = "";
    if (project.links.playStore) {
      badgesHTML += `<a href="${project.links.playStore}" target="_blank" rel="noopener" class="card-badge card-badge--play">${PLAY_SVG}<span>Google Play</span></a>`;
    }

    // --- Inline badge links at end of title row (GitHub & YouTube with icon + name) ---
    let titleBadgesHTML = "";
    if (project.links.github) {
      titleBadgesHTML += `<a href="${project.links.github}" target="_blank" rel="noopener" class="card-badge card-badge--github card-badge--inline">${GITHUB_SVG}<span>GitHub</span></a>`;
    }
    if (project.links.youtube) {
      titleBadgesHTML += `<a href="${project.links.youtube}" target="_blank" rel="noopener" class="card-badge card-badge--youtube card-badge--inline">${YOUTUBE_SVG}<span>Demo Video</span></a>`;
    }

    card.innerHTML = `
            ${mediaHTML}
            <div class="project-card__body">
                <div class="project-card__top">
                    <div class="project-card__title-wrap">
                        <h3 class="project-card__title">${project.title}</h3>
                        ${statusHTML}
                    </div>
                    ${titleBadgesHTML ? `<div class="project-card__title-badges">${titleBadgesHTML}</div>` : ""}
                </div>
                <p class="project-card__desc">${project.description}</p>
                <ul class="project-card__features">${featuresHTML}</ul>
                ${badgesHTML ? `<div class="card-badges card-badges--project-links">${badgesHTML}</div>` : ""}
            </div>
        `;

    Carousel.init(card);

    return card;
  }

  static isVideoPath(src) {
    return /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(src);
  }

  /** Extracts video ID and Shorts flag from YouTube URLs for carousel embedding. */
  static youtubeEmbedInfo(src) {
    if (!/^https?:\/\//i.test(src)) return null;
    try {
      const url = new URL(src);
      const host = url.hostname.replace(/^www\./, "").toLowerCase();
      let id = null;
      let isShort = false;

      if (host === "youtu.be") {
        id = url.pathname.split("/").filter(Boolean)[0] || null;
      } else if (
        host === "youtube.com" ||
        host === "m.youtube.com" ||
        host === "youtube-nocookie.com"
      ) {
        const parts = url.pathname.split("/").filter(Boolean);
        if (parts[0] === "shorts" && parts[1]) {
          id = parts[1];
          isShort = true;
        } else if (parts[0] === "embed" && parts[1]) {
          id = parts[1];
        } else {
          id = url.searchParams.get("v");
        }
      }

      if (!id || !/^[A-Za-z0-9_-]{6,}$/.test(id)) return null;
      return {
        id,
        isShort,
        embedUrl: `https://www.youtube.com/embed/${id}?rel=0&playsinline=1&enablejsapi=1`,
      };
    } catch (e) {
      return null;
    }
  }

  static isVideoMedia(src) {
    if (Array.isArray(src)) {
      return src.some((item) => ProjectCards.isVideoPath(item));
    }
    return (
      ProjectCards.isVideoPath(src) ||
      Boolean(ProjectCards.youtubeEmbedInfo(src))
    );
  }

  static resolveMediaPath(project, file) {
    const path = /^(https?:)?\/|^assets\//.test(file)
      ? file
      : `${PROJECT_IMAGES_BASE}/${project.id}/${file}`;
    return path.replace(/ /g, "%20");
  }

  /**
   * Full media paths of a project, taken from data/project-images.js.
   * Files are looked up in <PROJECT_IMAGES_BASE>/<project id>/ — unless an entry
   * is already a full URL, an absolute path, or starts with "assets/".
   * Array entries represent sequential video clips played as one slide.
   */
  static imagePaths(project) {
    const files =
      (typeof PROJECT_IMAGES !== "undefined" && PROJECT_IMAGES[project.id]) || [];
    return files.map((file) =>
      Array.isArray(file)
        ? file.map((clip) => ProjectCards.resolveMediaPath(project, clip))
        : ProjectCards.resolveMediaPath(project, file),
    );
  }

  static playBadgeHTML() {
    return `<span class="store-badge" aria-label="Google Play">${PLAY_SVG}<span>Google Play</span></span>`;
  }
}
