<img src="icons/icon128.png" align="left">

# Youtube Speed Control

A simple way to control speed of YouTube video playback in [Firefox](https://addons.mozilla.org/en-US/firefox/addon/youtube-speed-control/)

**Updated for Firefox Manifest V3 (2024+)**

![](src/option/YouTubeSpeedOption.jpg)

## Features

- Control playback speed using keyboard shortcuts
- Press `+` to increase and `-` to decrease the playback speed
- Press `*` to reset speed (toggles between 1.0x and previous speed)
- Use `Shift + mouse wheel` to adjust speed
- Works on YouTube Music as well
- Customizable keyboard shortcuts
- Multiple display options for the speed indicator
- Option to remember speed across videos

## Installation

### Firefox Add-ons (Recommended)
Install from [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/youtube-speed-control/)

### Manual Installation (Developer)
1. Open Firefox and go to `about:debugging`
2. Click "This Firefox" in the sidebar
3. Click "Load Temporary Add-on"
4. Select the `manifest.json` file from this folder

## Configuration

Click the extension icon or go to the extension settings to customize:
- Keyboard shortcuts for speed up/down/reset
- Speed change step (default: 0.25)
- Enable/disable mouse wheel control
- Invert mouse wheel direction
- Remember speed across videos
- Display options (Always, Fade In/Out, Simple, None)

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `+` (or `=`) | Increase speed |
| `-` | Decrease speed |
| `*` | Reset to 1.0x / Toggle previous speed |

## Requirements

- Firefox 109.0 or later (Manifest V3 support)

## Compatibility Note

This extension may not work together with "Enhancer for YouTube™" or similar extensions that modify the YouTube player.

## Changelog

### v2.0.0 (2024)
- Upgraded to Manifest V3 for modern Firefox
- Replaced deprecated `DOMNodeInserted` with `MutationObserver`
- Updated to modern JavaScript (ES6+ classes, async/await)
- Added support for YouTube Music
- Improved error handling
- Better fullscreen support
- Fixed various compatibility issues

### v1.1.4 (2022)
- Last Manifest V2 version

