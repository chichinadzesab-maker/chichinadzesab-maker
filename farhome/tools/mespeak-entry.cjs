// Bundled into public/vendor/mespeak.js (robot voice engine, eSpeak via meSpeak.js, GPL)
const meSpeak = require('mespeak');
meSpeak.loadConfig(require('mespeak/src/mespeak_config.json'));
meSpeak.loadVoice(require('mespeak/voices/en/en-us.json'));
module.exports = meSpeak;
