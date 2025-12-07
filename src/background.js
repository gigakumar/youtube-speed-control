// Background script for YouTube Speed Control Extension (Manifest V3)

// Handle extension icon click - open options page
browser.action.onClicked.addListener(() => {
  browser.runtime.openOptionsPage();
});

// Handle messages from content scripts
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message === 'show_action' || message === 'show_page_action') {
    // In MV3, action is always visible, but we can update the badge/title if needed
    if (sender.tab?.id) {
      browser.action.setTitle({
        tabId: sender.tab.id,
        title: 'YouTube Speed Control - Active'
      });
    }
  }
  return false;
});
