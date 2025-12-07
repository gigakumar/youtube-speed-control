/**
 * YouTube Playback Speed Control - Content Script
 * Updated for Firefox Manifest V3 (2024+)
 */

(function() {
  'use strict';

  // Prevent multiple injections
  if (window.youtubeSpeedControlInitialized) return;
  window.youtubeSpeedControlInitialized = true;

  /**
   * Enum for rate change actions
   */
  const RATE_ACTIONS = Object.freeze({
    FASTER: 'faster',
    SLOWER: 'slower',
    RESET: 'reset',
  });

  /**
   * Default settings
   */
  const DEFAULT_SETTINGS = {
    speed: 1,
    speedStep: 0.25,
    slowerKeyCode: '109,189,173',
    fasterKeyCode: '107,187,61',
    resetKeyCode: '106',
    displayOption: 'FadeInFadeOut',
    allowMouseWheel: true,
    mouseInvert: false,
    rememberSpeed: false,
  };

  /**
   * Application state
   */
  const state = {
    settings: { ...DEFAULT_SETTINGS },
    resetedSpeed: 100,
    videoControllers: new WeakMap(),
    observer: null,
    initialized: false,
  };

  /**
   * Speed utilities - using integers to avoid floating point issues
   */
  const SpeedUtils = {
    getSpeed: () => {
      const speed = Number(state.settings.speed);
      return isNaN(speed) ? 100 : speed;
    },
    
    getStepSpeed: () => {
      const step = Number(state.settings.speedStep);
      return isNaN(step) ? 25 : step;
    },
    
    getPlaybackRate: () => SpeedUtils.getSpeed() / 100,
    
    setSpeed: (value) => {
      state.settings.speed = Number(value);
    },
    
    formatSpeed: (speed) => (speed / 100).toFixed(2),
  };

  /**
   * Video Controller class - manages speed controls for a video element
   */
  class VideoController {
    constructor(videoElement) {
      if (state.videoControllers.has(videoElement)) return;
      
      this.video = videoElement;
      this.speedIndicator = null;
      this.panel = null;
      
      state.videoControllers.set(videoElement, this);
      
      if (!state.settings.rememberSpeed) {
        SpeedUtils.setSpeed(100);
      }
      
      this.initializeControls();
      this.attachVideoListeners();
      this.applyCurrentSpeed();
    }

    attachVideoListeners() {
      this.video.addEventListener('play', () => {
        this.applyCurrentSpeed();
      });

      this.video.addEventListener('ratechange', () => {
        if (this.video.readyState === 0) return;
        
        const currentSpeed = this.getVideoSpeed();
        SpeedUtils.setSpeed(currentSpeed);
        
        if (this.speedIndicator) {
          this.speedIndicator.textContent = SpeedUtils.formatSpeed(currentSpeed);
        }
        
        // Save speed to storage
        browser.storage.sync.set({ speed: currentSpeed / 100 }).catch(console.error);
      });
    }

    getVideoSpeed() {
      // Convert playback rate to integer (e.g., 1.25 -> 125)
      return Math.round(this.video.playbackRate * 100);
    }

    applyCurrentSpeed() {
      try {
        this.video.playbackRate = SpeedUtils.getPlaybackRate();
      } catch (e) {
        console.warn('Could not set playback rate:', e);
      }
    }

    initializeControls() {
      // Check if panel already exists
      const existingPanel = this.video.parentElement?.parentElement?.querySelector('#PlayBackRatePanel');
      if (existingPanel) {
        this.panel = existingPanel;
        this.speedIndicator = existingPanel.querySelector('#PlayBackRate');
        return;
      }

      const container = this.video.parentElement?.parentElement;
      if (!container) return;

      // Create control panel
      const panel = document.createElement('div');
      panel.id = 'PlayBackRatePanel';
      panel.className = 'PlayBackRatePanel';

      // Create buttons
      const btnDecrease = this.createButton('SpeedDown', 'ysc-btn ysc-btn-left', '<<');
      const btnSpeed = this.createButton('PlayBackRate', 'ysc-btn', SpeedUtils.formatSpeed(SpeedUtils.getSpeed()));
      const btnIncrease = this.createButton('SpeedUp', 'ysc-btn ysc-btn-right', '>>');

      this.speedIndicator = btnSpeed;
      this.panel = panel;

      // Apply display option
      this.applyDisplayOption(panel, btnDecrease, btnSpeed, btnIncrease);

      // Assemble panel
      panel.appendChild(btnIncrease);
      panel.appendChild(btnSpeed);
      panel.appendChild(btnDecrease);

      // Insert into DOM
      container.insertBefore(panel, this.video.parentElement);

      // Event listeners for panel
      this.attachPanelListeners(container, panel, btnDecrease, btnSpeed, btnIncrease);
    }

    createButton(id, className, text) {
      const btn = document.createElement('button');
      btn.id = id;
      btn.className = className;
      btn.textContent = text;
      btn.type = 'button';
      return btn;
    }

    applyDisplayOption(panel, btnDecrease, btnSpeed, btnIncrease) {
      const option = state.settings.displayOption;

      switch (option) {
        case 'None':
          panel.style.display = 'none';
          btnIncrease.style.display = 'none';
          btnDecrease.style.display = 'none';
          btnSpeed.style.border = 'none';
          btnSpeed.style.background = 'transparent';
          break;
        case 'Always':
          panel.style.display = 'inline';
          break;
        case 'Simple':
          panel.style.display = 'inline';
          btnIncrease.style.display = 'none';
          btnDecrease.style.display = 'none';
          btnSpeed.style.border = 'none';
          btnSpeed.style.background = 'transparent';
          break;
        case 'FadeInFadeOut':
        default:
          panel.style.display = 'none';
          break;
      }
    }

    attachPanelListeners(container, panel, btnDecrease, btnSpeed, btnIncrease) {
      // Mouse hover events
      container.addEventListener('mouseenter', () => {
        if (state.settings.displayOption === 'FadeInFadeOut') {
          panel.style.display = 'inline';
        }
      });

      container.addEventListener('mouseleave', () => {
        if (state.settings.displayOption === 'FadeInFadeOut' && 
            panel.className !== 'PlayBackRatePanelFullScreen') {
          panel.style.display = 'none';
        }
      });

      // Button click events
      panel.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (e.target === btnDecrease) {
          changeRate(RATE_ACTIONS.SLOWER);
        } else if (e.target === btnIncrease) {
          changeRate(RATE_ACTIONS.FASTER);
        } else if (e.target === btnSpeed) {
          changeRate(RATE_ACTIONS.RESET);
        }
      }, true);

      // Prevent double-click from triggering fullscreen
      panel.addEventListener('dblclick', (e) => {
        e.preventDefault();
        e.stopPropagation();
      }, true);
    }
  }

  /**
   * Change playback rate for all videos
   */
  function changeRate(action) {
    const videos = document.querySelectorAll('video:not(.vc-cancelled)');
    
    if (videos.length === 0) return;

    let newSpeed;
    const currentSpeed = SpeedUtils.getSpeed();
    const stepSpeed = SpeedUtils.getStepSpeed();

    switch (action) {
      case RATE_ACTIONS.FASTER:
        newSpeed = Math.min(currentSpeed + stepSpeed, 1600);
        break;
      case RATE_ACTIONS.SLOWER:
        newSpeed = Math.max(currentSpeed - stepSpeed, 10); // Min 0.1x speed
        break;
      case RATE_ACTIONS.RESET:
        if (currentSpeed === 100) {
          newSpeed = state.resetedSpeed || 100;
        } else {
          state.resetedSpeed = currentSpeed;
          newSpeed = 100;
        }
        break;
      default:
        return;
    }

    // Apply new speed to all videos
    videos.forEach(video => {
      try {
        video.playbackRate = newSpeed / 100;
      } catch (e) {
        console.warn('Could not set playback rate:', e);
      }
    });

    // Flash the panel briefly if hidden
    showPanelBriefly();
  }

  /**
   * Show panel briefly when speed changes
   */
  function showPanelBriefly() {
    const panel = document.getElementById('PlayBackRatePanel');
    if (!panel) return;

    const savedDisplay = panel.style.display;
    if (savedDisplay === 'none') {
      panel.style.display = 'inline';
      setTimeout(() => {
        panel.style.display = savedDisplay;
      }, 500);
    }
  }

  /**
   * Handle keyboard events
   */
  function handleKeyDown(e) {
    // Don't trigger when typing in input fields
    const activeElement = document.activeElement;
    if (activeElement && 
        (activeElement.tagName === 'INPUT' || 
         activeElement.tagName === 'TEXTAREA' ||
         activeElement.isContentEditable)) {
      return;
    }

    const keyCode = e.which || e.keyCode;
    const { fasterKeyCode, slowerKeyCode, resetKeyCode } = state.settings;

    const matchesKey = (codes) => codes && codes.match(new RegExp(`(?:^|,)${keyCode}(?:,|$)`));

    if (matchesKey(fasterKeyCode)) {
      changeRate(RATE_ACTIONS.FASTER);
      e.preventDefault();
    } else if (matchesKey(slowerKeyCode)) {
      changeRate(RATE_ACTIONS.SLOWER);
      e.preventDefault();
    } else if (matchesKey(resetKeyCode)) {
      changeRate(RATE_ACTIONS.RESET);
      e.preventDefault();
    }
  }

  /**
   * Handle mouse wheel events (Shift + Wheel)
   */
  function handleWheel(e) {
    if (!e.shiftKey || !state.settings.allowMouseWheel) return;

    const deltaY = e.deltaY;
    if (deltaY === 0) return;

    e.preventDefault();

    if (state.settings.mouseInvert) {
      changeRate(deltaY > 0 ? RATE_ACTIONS.FASTER : RATE_ACTIONS.SLOWER);
    } else {
      changeRate(deltaY > 0 ? RATE_ACTIONS.SLOWER : RATE_ACTIONS.FASTER);
    }
  }

  /**
   * Handle fullscreen changes
   */
  function handleFullscreen() {
    const panel = document.getElementById('PlayBackRatePanel');
    if (!panel) return;

    if (document.fullscreenElement) {
      panel.className = 'PlayBackRatePanelFullScreen';
      panel.style.display = 'inline';
    } else {
      panel.className = 'PlayBackRatePanel';
      if (state.settings.displayOption === 'FadeInFadeOut') {
        panel.style.display = 'none';
      }
    }
  }

  /**
   * Initialize video controller for new video elements
   */
  function initializeVideoElement(video) {
    if (!state.videoControllers.has(video)) {
      new VideoController(video);
    }
  }

  /**
   * Set up MutationObserver to detect new video elements
   * (Replaces deprecated DOMNodeInserted)
   */
  function setupObserver() {
    if (state.observer) return;

    state.observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        // Check added nodes
        for (const node of mutation.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;

          if (node.tagName === 'VIDEO') {
            initializeVideoElement(node);
          } else if (node.querySelectorAll) {
            const videos = node.querySelectorAll('video');
            videos.forEach(initializeVideoElement);
          }
        }
      }
    });

    state.observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  /**
   * Initialize the extension
   */
  async function initialize() {
    if (state.initialized) return;

    try {
      // Load settings from storage
      const storage = await browser.storage.sync.get(DEFAULT_SETTINGS);
      
      state.settings.speed = Number(storage.speed) * 100;
      state.settings.speedStep = Number(storage.speedStep) * 100;
      state.settings.slowerKeyCode = storage.slowerKeyCode;
      state.settings.fasterKeyCode = storage.fasterKeyCode;
      state.settings.resetKeyCode = storage.resetKeyCode;
      state.settings.displayOption = storage.displayOption;
      state.settings.allowMouseWheel = Boolean(storage.allowMouseWheel);
      state.settings.mouseInvert = Boolean(storage.mouseInvert);
      state.settings.rememberSpeed = Boolean(storage.rememberSpeed);

      // Wait for DOM to be ready
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setupUI);
      } else {
        setupUI();
      }

      state.initialized = true;
    } catch (error) {
      console.error('YouTube Speed Control: Failed to initialize', error);
    }
  }

  /**
   * Set up UI and event listeners
   */
  function setupUI() {
    // Initialize existing video elements
    const videos = document.querySelectorAll('video');
    videos.forEach(initializeVideoElement);

    // Set up observer for dynamically added videos
    if (document.body) {
      setupObserver();
    } else {
      document.addEventListener('DOMContentLoaded', setupObserver);
    }

    // Event listeners
    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('wheel', handleWheel, { passive: false });
    document.addEventListener('fullscreenchange', handleFullscreen);

    // Listen for settings changes
    browser.storage.onChanged.addListener((changes, area) => {
      if (area !== 'sync') return;

      for (const [key, { newValue }] of Object.entries(changes)) {
        if (key === 'speed') {
          state.settings.speed = Number(newValue) * 100;
        } else if (key === 'speedStep') {
          state.settings.speedStep = Number(newValue) * 100;
        } else if (key in state.settings) {
          state.settings[key] = newValue;
        }
      }
    });

    // Notify background script
    browser.runtime.sendMessage('show_action').catch(() => {
      // Ignore errors if background script is not ready
    });
  }

  // Start initialization
  initialize();
})();

