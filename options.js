
const DEFAULT_MODEL = {
  anthropic: 'claude-haiku-4-5',
  openai: 'gpt-4o-mini',
  gemini: 'gemini-2.5-flash'
};

const $ = (id) => document.getElementById(id);

async function load() {
  const {
    provider = 'gemini',
    apiKey = '',
    model = ''
  } = await chrome.storage.local.get([
    'provider',
    'apiKey',
    'model'
  ]);

  $('provider').value = provider;
  $('key').value = apiKey;
  $('model').value = model || DEFAULT_MODEL[provider];
}

// Change default model when provider changes
$('provider').addEventListener('change', () => {
  const provider = $('provider').value;

  $('model').value = DEFAULT_MODEL[provider];
});

// Save API settings
$('save').addEventListener('click', async () => {
  const provider = $('provider').value;
  const apiKey = $('key').value.trim();
  const model = $('model').value.trim() || DEFAULT_MODEL[provider];

  await chrome.storage.local.set({
    provider,
    apiKey,
    model
  });

  $('status').textContent = 'Settings saved successfully!';

  setTimeout(() => {
    $('status').textContent = '';
  }, 2500);
});

load();
