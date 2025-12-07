/**
 * YouTube Playback Speed Control - Options Page
 * Updated for Firefox Manifest V3 (2024+)
 */

'use strict';

const DEFAULT_STORAGE = Object.freeze({
  speedStep: 0.25,
  slowerKeyCode: '109,189,173',
  fasterKeyCode: '107,187,61',
  resetKeyCode: '106',
  displayOption: 'FadeInFadeOut',
  allowMouseWheel: true,
  mouseInvert: false,
  rememberSpeed: false,
});

/**
 * Validates numeric input - only allows digits and decimal point
 */
function keyPressHandler(event) {
  const char = String.fromCharCode(event.keyCode);
  const value = event.target.value;
  
  if (!/[\d.]$/.test(char) || !/^\d*\.?\d*$/.test(value + char)) {
    event.preventDefault();
    event.stopPropagation();
  }
}

/**
 * Save options to browser storage
 */
async function onSave() {
  try {
    let displayValue = 'FadeInFadeOut';
    
    const speedStep = document.getElementById('speedStep').value;
    const slowerKeyInput = document.getElementById('slowerKeyInput').value;
    const fasterKeyInput = document.getElementById('fasterKeyInput').value;
    const resetKeyInput = document.getElementById('resetKeyInput').value;
    const allowMouseWheel = document.getElementById('allowMouseWheel').checked;
    const mouseInvert = document.getElementById('mouseInvert').checked;
    const rememberSpeed = document.getElementById('rememberSpeed').checked;
    const displayOptions = document.getElementsByName('displayOption');

    for (const option of displayOptions) {
      if (option.checked) {
        displayValue = option.value;
        break;
      }
    }

    const parsedSpeedStep = isNaN(parseFloat(speedStep)) 
      ? DEFAULT_STORAGE.speedStep 
      : Number(speedStep);

    await browser.storage.sync.set({
      speedStep: parsedSpeedStep,
      slowerKeyCode: slowerKeyInput,
      fasterKeyCode: fasterKeyInput,
      resetKeyCode: resetKeyInput,
      displayOption: displayValue,
      mouseInvert: mouseInvert,
      allowMouseWheel: allowMouseWheel,
      rememberSpeed: rememberSpeed,
    });

    showStatus('Options saved');
  } catch (error) {
    console.error('Failed to save options:', error);
    showStatus('Error saving options', true);
  }
}

/**
 * Load options from browser storage
 */
async function loadFromStorage() {
  try {
    const store = await browser.storage.sync.get(DEFAULT_STORAGE);
    
    document.getElementById('speedStep').value = Number(store.speedStep).toFixed(2);
    document.getElementById('slowerKeyInput').value = store.slowerKeyCode;
    document.getElementById('fasterKeyInput').value = store.fasterKeyCode;
    document.getElementById('resetKeyInput').value = store.resetKeyCode;
    
    const displayOption = document.getElementById(store.displayOption);
    if (displayOption) {
      displayOption.checked = true;
    }
    
    document.getElementById('allowMouseWheel').checked = store.allowMouseWheel;
    document.getElementById('mouseInvert').checked = store.mouseInvert;
    document.getElementById('rememberSpeed').checked = store.rememberSpeed;
  } catch (error) {
    console.error('Failed to load options:', error);
    showStatus('Error loading options', true);
  }
}

/**
 * Reset options to defaults
 */
async function resetStorage() {
  try {
    await browser.storage.sync.set(DEFAULT_STORAGE);
    await loadFromStorage();
    showStatus('Default options restored');
  } catch (error) {
    console.error('Failed to reset options:', error);
    showStatus('Error resetting options', true);
  }
}

/**
 * Show status message
 */
function showStatus(message, isError = false) {
  const statusElem = document.getElementById('status');
  statusElem.textContent = message;
  statusElem.style.color = isError ? '#ff4444' : '';
  
  setTimeout(() => {
    statusElem.textContent = '';
  }, 2000);
}

/**
 * Initialize key select dropdowns
 */
async function initializeKeySelects() {
  const fasterKeySelect = document.getElementById('fasterKeyInput');
  const slowerKeySelect = document.getElementById('slowerKeyInput');
  const resetKeySelect = document.getElementById('resetKeyInput');

  try {
    const response = await fetch('keycodedict.json');
    const keyDict = await response.json();

    // Clear existing options
    fasterKeySelect.innerHTML = '';
    slowerKeySelect.innerHTML = '';
    resetKeySelect.innerHTML = '';

    // Populate dropdowns
    for (const element of keyDict.keycodedict) {
      fasterKeySelect.appendChild(new Option(element.input, element.keycode));
      slowerKeySelect.appendChild(new Option(element.input, element.keycode));
      resetKeySelect.appendChild(new Option(element.input, element.keycode));
    }

    // Load saved values
    await loadFromStorage();
  } catch (error) {
    console.error('Failed to load key dictionary:', error);
    showStatus('Error loading key options', true);
  }
}

/**
 * Initialize the options page
 */
function handleDOMContentLoaded() {
  // Set up event listeners
  document.getElementById('save').addEventListener('click', onSave);
  document.getElementById('restore').addEventListener('click', resetStorage);
  document.getElementById('speedStep').addEventListener('keypress', keyPressHandler);

  // Initialize key selects and load options
  initializeKeySelects();
}

document.addEventListener('DOMContentLoaded', handleDOMContentLoaded);

