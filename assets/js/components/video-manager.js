/**
 * video-manager.js — centralized video playback manager.
 *
 * Enforces a strict single-active-video rule across the entire application:
 *  1. Only one video may play at a time; starting Video B pauses Video A.
 *  2. Automatically pauses the active video when navigating to another screen/tab.
 *  3. Automatically pauses when leaving an app card (scrolling off-screen) or
 *     switching away from the video slide inside a card carousel.
 *  4. Never auto-resumes playback when returning; the user must press Play again.
 */

class VideoManager {
  static _entries = new Map(); // mediaElement -> { type, element, slide, card, media, playBtn }
  static _activeEntry = null;
  static _visibilityObserver = null;
  static _visibilityMap = new WeakMap(); // observed Element -> boolean
  static _observedElements = new WeakSet();
  static _initialized = false;
  static _youtubeListenerCounter = 0;

  /**
   * Initializes global navigation, page-visibility, and card-visibility handlers.
   * Safe to call multiple times (idempotent).
   */
  static init() {
    if (this._initialized) return;
    this._initialized = true;

    this._initVisibilityObserver();

    // Pause when switching browser tabs or minimizing
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.pauseAll();
    });

    // Pause on route/hash/history navigation or page unload
    window.addEventListener("hashchange", () => this.pauseAll());
    window.addEventListener("popstate", () => this.pauseAll());
    window.addEventListener("pagehide", () => this.pauseAll());

    // Pause immediately when clicking any navigation or external link
    document.addEventListener("click", (e) => {
      const link = e.target.closest("a[href]");
      if (!link) return;
      this.pauseAll();
    });

    // Listen for YouTube iframe state changes (if any YouTube embeds exist)
    window.addEventListener("message", (e) => {
      if (
        e.origin !== "https://www.youtube.com" &&
        e.origin !== "https://www.youtube-nocookie.com"
      ) {
        return;
      }
      let data = e.data;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch (_) {
          return;
        }
      }
      if (!data || data.event !== "onStateChange") return;

      const entry = this._findEntryByWindow(e.source);
      if (!entry) return;

      if (data.info === 1) {
        // Playing
        this.pauseAllExcept(entry);
        this._activeEntry = entry;
        this._syncSlideUI(entry, true);
      } else if (data.info === 2 || data.info === 0) {
        // Paused or ended
        this._syncSlideUI(entry, false);
        if (this._activeEntry === entry) this._activeEntry = null;
      }
    });
  }

  /** Creates a single IntersectionObserver tracking card and media visibility. */
  static _initVisibilityObserver() {
    if (typeof IntersectionObserver === "undefined") return;

    this._visibilityObserver = new IntersectionObserver(
      (records) => {
        records.forEach((record) => {
          const isVisible =
            record.isIntersecting && record.intersectionRatio >= 0.15;
          this._visibilityMap.set(record.target, isVisible);
        });

        if (!this._activeEntry) return;
        const { card, media } = this._activeEntry;
        const cardLeft =
          card &&
          this._visibilityMap.has(card) &&
          !this._visibilityMap.get(card);
        const mediaLeft =
          media &&
          this._visibilityMap.has(media) &&
          !this._visibilityMap.get(media);

        if (cardLeft || mediaLeft) {
          this.pauseEntry(this._activeEntry);
        }
      },
      { threshold: [0, 0.15, 0.5] },
    );
  }

  /**
   * Registers a video element (or YouTube iframe) under centralized management.
   * All play/pause transitions go through VideoManager instead of per-card state.
   */
  static register({ slide, card, video = null, iframe = null, playBtn = null }) {
    this.init();
    this._pruneDisconnected();

    const element = video || iframe;
    if (!element || this._entries.has(element)) return;

    const media = card ? card.querySelector(".project-card__media") : null;
    const entry = {
      type: video ? "html5" : "youtube",
      element,
      slide: slide || null,
      card: card || null,
      media,
      playBtn: playBtn || null,
    };

    this._entries.set(element, entry);
    this._observeTarget(card);
    this._observeTarget(media);

    if (video) {
      if (playBtn) {
        playBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.play(video);
        });
      }

      // Enforce single-active-video even when triggered via native <video> controls
      video.addEventListener("play", () => {
        if (document.hidden) {
          video.pause();
          return;
        }
        this.pauseAllExcept(entry);
        this._activeEntry = entry;
        this._syncSlideUI(entry, true);
      });

      video.addEventListener("pause", () => {
        this._syncSlideUI(entry, false);
        if (this._activeEntry === entry) this._activeEntry = null;
      });

      video.addEventListener("ended", () => {
        this._syncSlideUI(entry, false);
        if (this._activeEntry === entry) this._activeEntry = null;
      });
    } else if (iframe) {
      const subscribeYouTube = () => {
        if (!iframe.contentWindow) return;
        const listenerId = ++this._youtubeListenerCounter;
        iframe.contentWindow.postMessage(
          JSON.stringify({ event: "listening", id: listenerId }),
          "*",
        );
      };
      iframe.addEventListener("load", subscribeYouTube);
      subscribeYouTube();
    }
  }

  /**
   * Scans a container for any video elements not yet registered via Carousel.
   */
  static registerContainer(root = document) {
    this.init();
    if (!root) return;
    root.querySelectorAll("video").forEach((video) => {
      if (this._entries.has(video)) return;
      const slide = video.closest(".screenshots-video-slide");
      const card = video.closest(".project-card");
      const playBtn = slide ? slide.querySelector(".video-play-overlay") : null;
      this.register({ slide, card, video, playBtn });
    });
  }

  /** Starts playback of a registered media element, pausing any other active video. */
  static play(element) {
    const entry = this._entries.get(element);
    if (!entry) return;

    this.pauseAllExcept(entry);
    this._activeEntry = entry;

    if (entry.type === "html5") {
      const playPromise = entry.element.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          if (this._activeEntry === entry) this._activeEntry = null;
          this._syncSlideUI(entry, false);
        });
      }
    } else if (entry.type === "youtube" && entry.element.contentWindow) {
      entry.element.contentWindow.postMessage(
        '{"event":"command","func":"playVideo","args":""}',
        "*",
      );
      this._syncSlideUI(entry, true);
    }
  }

  /** Pauses a specific registered entry without affecting others. */
  static pauseEntry(entry) {
    if (!entry) return;

    if (entry.type === "html5") {
      if (!entry.element.paused && !entry.element.ended) {
        entry.element.pause();
      }
      this._syncSlideUI(entry, false);
    } else if (entry.type === "youtube") {
      if (entry.element.contentWindow) {
        entry.element.contentWindow.postMessage(
          '{"event":"command","func":"pauseVideo","args":""}',
          "*",
        );
      }
      this._syncSlideUI(entry, false);
    }

    if (this._activeEntry === entry) {
      this._activeEntry = null;
    }
  }

  /** Pauses all videos except the specified active entry. */
  static pauseAllExcept(activeEntry) {
    this._entries.forEach((entry) => {
      if (entry !== activeEntry) {
        this.pauseEntry(entry);
      }
    });
  }

  /** Pauses every video in the application and clears active state. */
  static pauseAll() {
    this._entries.forEach((entry) => {
      this.pauseEntry(entry);
    });
    this._activeEntry = null;
  }

  /**
   * Called by Carousel when the active slide changes inside a card.
   * Pauses any video belonging to that card whose slide is no longer active.
   */
  static handleSlideChange(card, activeSlide) {
    this._entries.forEach((entry) => {
      if (entry.card === card && entry.slide !== activeSlide) {
        this.pauseEntry(entry);
      }
    });
  }

  /** Returns the currently playing HTMLVideoElement/iframe, or null if paused. */
  static getActiveElement() {
    return this._activeEntry ? this._activeEntry.element : null;
  }

  static _observeTarget(el) {
    if (!el || !this._visibilityObserver || this._observedElements.has(el)) {
      return;
    }
    this._observedElements.add(el);
    this._visibilityObserver.observe(el);
  }

  static _syncSlideUI(entry, isPlaying) {
    if (entry.slide) {
      entry.slide.classList.toggle("is-playing", Boolean(isPlaying));
    }
  }

  static _findEntryByWindow(win) {
    if (!win) return null;
    for (const entry of this._entries.values()) {
      if (entry.type === "youtube" && entry.element.contentWindow === win) {
        return entry;
      }
    }
    return null;
  }

  static _pruneDisconnected() {
    this._entries.forEach((entry, element) => {
      if (!element.isConnected) {
        if (this._activeEntry === entry) this._activeEntry = null;
        this._entries.delete(element);
      }
    });
  }
}
