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
  static _entries = new Map(); // mediaElement -> { type, element, slide, card, media, playBtn, playlist, clipIndex, syncTimeline }
  static _activeEntry = null;
  static _visibilityObserver = null;
  static _visibilityMap = new WeakMap(); // observed Element -> boolean
  static _observedElements = new WeakSet();
  static _boundPlayBtns = new WeakSet();
  static _boundPlaylists = new WeakSet();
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
   * Registers video element(s) or a YouTube iframe under centralized management.
   * When multiple `videos` are passed for one slide, they play sequentially as
   * one continuous video without combining files.
   */
  static register({
    slide,
    card,
    video = null,
    videos = null,
    iframe = null,
    playBtn = null,
    wasDragged = null,
  }) {
    this.init();
    this._pruneDisconnected();

    const clipList =
      videos && videos.length > 0 ? [...videos] : video ? [video] : [];

    if (clipList.length > 0) {
      const media = card ? card.querySelector(".project-card__media") : null;
      this._observeTarget(card);
      this._observeTarget(media);

      if (playBtn && !this._boundPlayBtns.has(playBtn)) {
        this._boundPlayBtns.add(playBtn);
        playBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.playSlide(slide);
        });
      }

      const syncTimeline =
        clipList.length > 1
          ? this._initUnifiedPlaylist(slide, clipList, wasDragged)
          : null;

      clipList.forEach((clip, clipIndex) => {
        if (!clip || this._entries.has(clip)) return;
        const entry = {
          type: "html5",
          element: clip,
          slide: slide || null,
          card: card || null,
          media,
          playBtn: playBtn || null,
          playlist: clipList,
          clipIndex,
          syncTimeline,
        };
        this._entries.set(clip, entry);

        // Enforce single-active-video even when triggered via native <video> controls
        clip.addEventListener("play", () => {
          if (document.hidden) {
            clip.pause();
            return;
          }
          this.pauseAllExcept(entry);
          this._activeEntry = entry;
          this._syncSlideUI(entry, true);

          // Pre-buffer the next clip while the current clip plays
          const nextClip = clipList[clipIndex + 1];
          if (nextClip && nextClip.preload !== "auto") {
            nextClip.preload = "auto";
          }
          if (syncTimeline) syncTimeline();
        });

        clip.addEventListener("pause", () => {
          // HTML5 fires `pause` right before `ended`; let `ended` hand off seamlessly.
          if (clip.ended && clipIndex < clipList.length - 1) {
            return;
          }
          this._syncSlideUI(entry, false);
          if (this._activeEntry === entry) this._activeEntry = null;
          if (syncTimeline) syncTimeline();
        });

        clip.addEventListener("ended", () => {
          if (clipIndex < clipList.length - 1) {
            const nextClip = clipList[clipIndex + 1];
            const shouldContinue =
              this._activeEntry === entry && !document.hidden;
            clip.hidden = true;
            nextClip.hidden = false;
            nextClip.currentTime = 0;
            if (shouldContinue) {
              this.play(nextClip);
              return;
            }
          } else if (clipList.length > 1) {
            // Finished final clip: reset to first clip for next manual Play
            clipList.forEach((c, idx) => {
              c.hidden = idx !== 0;
              c.currentTime = 0;
            });
          }
          this._syncSlideUI(entry, false);
          if (this._activeEntry === entry) this._activeEntry = null;
          if (syncTimeline) syncTimeline();
        });
      });
      return;
    }

    if (!iframe || this._entries.has(iframe)) return;

    const media = card ? card.querySelector(".project-card__media") : null;
    const entry = {
      type: "youtube",
      element: iframe,
      slide: slide || null,
      card: card || null,
      media,
      playBtn: playBtn || null,
      playlist: null,
      clipIndex: 0,
      syncTimeline: null,
    };

    this._entries.set(iframe, entry);
    this._observeTarget(card);
    this._observeTarget(media);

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

  /** Plays the currently visible clip inside a slide (or single video). */
  static playSlide(slide) {
    if (!slide) return;
    this.prepareSlideMedia(slide);
    const activeClip =
      slide.querySelector("video:not([hidden])") ||
      slide.querySelector("video");
    if (activeClip) {
      this.play(activeClip);
    }
  }

  /** Toggles play/pause on a slide's active video clip. */
  static toggleSlide(slide) {
    if (!slide) return;
    if (this._activeEntry && this._activeEntry.slide === slide) {
      this.pauseEntry(this._activeEntry);
    } else {
      this.playSlide(slide);
    }
  }

  /** Loads metadata for all clips in a playlist slide on demand ("while we need video"). */
  static prepareSlideMedia(slide) {
    if (!slide) return;
    slide.querySelectorAll("video").forEach((clip) => {
      if (clip.preload === "none") {
        clip.preload = "metadata";
      }
    });
  }

  /**
   * Builds one unified video timeline, scrubber, mute, and fullscreen control bar
   * across sequential clips so they play and scrub like a single continuous video.
   */
  static _initUnifiedPlaylist(slide, clipList, wasDragged) {
    if (!slide || this._boundPlaylists.has(slide)) return null;
    this._boundPlaylists.add(slide);

    const stage = slide.querySelector(".screenshots-video-stage");
    const controls = slide.querySelector(".unified-video-controls");
    const playToggle = controls && controls.querySelector(".uvc-play");
    const muteToggle = controls && controls.querySelector(".uvc-mute");
    const fsToggle = controls && controls.querySelector(".uvc-fullscreen");
    const timeLabel = controls && controls.querySelector(".uvc-time");
    const seekInput = controls && controls.querySelector(".uvc-seek");
    if (!stage || !controls || !timeLabel || !seekInput) return null;

    let isScrubbing = false;

    const formatTime = (sec) => {
      if (!Number.isFinite(sec) || sec < 0) return "0:00";
      const whole = Math.floor(sec);
      const mins = Math.floor(whole / 60);
      const secs = String(whole % 60).padStart(2, "0");
      return `${mins}:${secs}`;
    };

    const getDurations = () =>
      clipList.map((clip) =>
        Number.isFinite(clip.duration) && clip.duration > 0 ? clip.duration : 0,
      );

    const getActiveIndex = () => {
      const idx = clipList.findIndex((clip) => !clip.hidden);
      return idx >= 0 ? idx : 0;
    };

    const syncTimeline = (overrideTime = null) => {
      const durations = getDurations();
      const total = durations.reduce((sum, d) => sum + d, 0);
      const activeIndex = getActiveIndex();
      let offset = 0;
      for (let i = 0; i < activeIndex; i++) offset += durations[i];
      const current =
        overrideTime !== null
          ? overrideTime
          : offset + (clipList[activeIndex].currentTime || 0);

      timeLabel.textContent = `${formatTime(current)} / ${formatTime(total)}`;
      if (!isScrubbing && overrideTime === null) {
        seekInput.max = total > 0 ? String(total) : "100";
        seekInput.value = String(Math.min(current, total || 0));
      }
    };

    const seekToCombined = (targetSeconds) => {
      this.prepareSlideMedia(slide);
      const durations = getDurations();
      let offset = 0;
      let targetIndex = clipList.length - 1;
      let clipOffset = 0;

      for (let i = 0; i < clipList.length; i++) {
        const dur = durations[i];
        if (dur === 0 || targetSeconds <= offset + dur || i === clipList.length - 1) {
          targetIndex = i;
          clipOffset = Math.max(0, dur > 0 ? Math.min(targetSeconds - offset, dur) : targetSeconds - offset);
          break;
        }
        offset += dur;
      }

      const currentIndex = getActiveIndex();
      const currentClip = clipList[currentIndex];
      const targetClip = clipList[targetIndex];
      const wasPlaying =
        Boolean(this._activeEntry && this._activeEntry.slide === slide);

      const applySeek = () => {
        try {
          targetClip.currentTime = clipOffset;
        } catch (_) {}
        syncTimeline();
      };

      if (targetIndex !== currentIndex) {
        if (wasPlaying) {
          // Mark target entry active first so pauseAllExcept does not drop .is-playing
          const targetEntry = this._entries.get(targetClip);
          if (targetEntry) this._activeEntry = targetEntry;
          this.pauseEntry(this._entries.get(currentClip));
        } else if (!currentClip.paused && !currentClip.ended) {
          currentClip.pause();
        }
        currentClip.hidden = true;
        targetClip.hidden = false;

        if (targetClip.readyState >= 1) applySeek();
        else targetClip.addEventListener("loadedmetadata", applySeek, { once: true });

        if (wasPlaying) {
          this.play(targetClip);
        }
      } else {
        if (targetClip.readyState >= 1) applySeek();
        else targetClip.addEventListener("loadedmetadata", applySeek, { once: true });
      }
    };

    clipList.forEach((clip) => {
      clip.addEventListener("loadedmetadata", () => syncTimeline());
      clip.addEventListener("durationchange", () => syncTimeline());
      clip.addEventListener("timeupdate", () => {
        if (!clip.hidden && !isScrubbing) syncTimeline();
      });
    });

    if (playToggle) {
      playToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        this.toggleSlide(slide);
      });
    }

    if (muteToggle) {
      muteToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        const nextMuted = !clipList[0].muted;
        clipList.forEach((clip) => {
          clip.muted = nextMuted;
        });
        slide.classList.toggle("is-muted", nextMuted);
      });
    }

    if (fsToggle) {
      fsToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else if (stage.requestFullscreen) {
          stage.requestFullscreen().catch(() => {});
        }
      });
    }

    seekInput.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      isScrubbing = true;
    });
    seekInput.addEventListener("input", (e) => {
      e.stopPropagation();
      const val = parseFloat(seekInput.value);
      if (Number.isFinite(val)) syncTimeline(val);
    });
    const finishScrub = (e) => {
      e.stopPropagation();
      const val = parseFloat(seekInput.value);
      isScrubbing = false;
      if (Number.isFinite(val)) seekToCombined(val);
    };
    seekInput.addEventListener("change", finishScrub);
    seekInput.addEventListener("pointerup", () => {
      isScrubbing = false;
    });
    seekInput.addEventListener("pointercancel", () => {
      isScrubbing = false;
    });

    stage.addEventListener("click", (e) => {
      if (wasDragged && wasDragged()) return;
      if (e.target.closest(".unified-video-controls, .video-play-overlay")) return;
      this.toggleSlide(slide);
    });

    // If this playlist slide is already the active (first) slide, fetch its metadata
    if (slide.parentElement && slide === slide.parentElement.firstElementChild) {
      this.prepareSlideMedia(slide);
    }

    syncTimeline();
    return syncTimeline;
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

    this._activeEntry = entry;
    this.pauseAllExcept(entry);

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

    const handoffInSameSlide =
      this._activeEntry &&
      this._activeEntry !== entry &&
      this._activeEntry.slide === entry.slide;

    if (entry.type === "html5") {
      if (!entry.element.paused && !entry.element.ended) {
        entry.element.pause();
      }
      if (!handoffInSameSlide) this._syncSlideUI(entry, false);
    } else if (entry.type === "youtube") {
      if (entry.element.contentWindow) {
        entry.element.contentWindow.postMessage(
          '{"event":"command","func":"pauseVideo","args":""}',
          "*",
        );
      }
      if (!handoffInSameSlide) this._syncSlideUI(entry, false);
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
    this.prepareSlideMedia(activeSlide);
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
