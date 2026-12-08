import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import { SafeStorage } from './storage';

const SPEECH_STORAGE_KEY = 'HINDI_SPEECH_ENABLED';
let isSpeechEnabled = true;
let cachedHindiVoiceId: string | undefined;
let cachedHindiLang: string = 'hi-IN';
let voiceLookupPromise: Promise<void> | null = null;
let voiceLookupDone = false;
let isCurrentlySpeaking = false;

async function resolveHindiVoice(): Promise<void> {
  if (Platform.OS === 'web') {
    voiceLookupDone = true;
    return;
  }
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    if (Array.isArray(voices) && voices.length > 0) {
      const exactMatch = voices.find((v) => {
        const lang = String(v.language || '').toLowerCase().replace('_', '-');
        return lang === 'hi-in';
      });
      const prefixMatch =
        exactMatch ||
        voices.find((v) => String(v.language || '').toLowerCase().startsWith('hi'));
      if (prefixMatch) {
        cachedHindiVoiceId = prefixMatch.identifier;
        cachedHindiLang = prefixMatch.language || 'hi-IN';
      }
    }
  } catch (e) {
  } finally {
    voiceLookupDone = true;
  }
}

// Pre-warm native TTS engine in background so native voice fonts are ready instantly
function warmUpSpeechEngine(): void {
  try {
    if (Platform.OS === 'web') return;
    Speech.speak(' ', {
      language: cachedHindiLang,
      ...(cachedHindiVoiceId ? { voice: cachedHindiVoiceId } : {}),
      rate: 1.15,
      volume: 0,
    });
  } catch (e) {}
}

// Auto-load setting, resolve Hindi voice, then warm up TTS engine on module load
loadHindiSpeechSetting().catch(() => {});
voiceLookupPromise = resolveHindiVoice().then(() => {
  warmUpSpeechEngine();
});

export async function loadHindiSpeechSetting(): Promise<boolean> {
  try {
    const val = await SafeStorage.getItem(SPEECH_STORAGE_KEY);
    if (val !== null && val !== undefined) {
      isSpeechEnabled = val === 'true';
    }
  } catch (e) {
    console.warn('Error loading speech setting:', e);
  }
  return isSpeechEnabled;
}

export function isHindiSpeechEnabled(): boolean {
  return isSpeechEnabled;
}

export function setHindiSpeechEnabled(enabled: boolean): void {
  isSpeechEnabled = enabled;
  SafeStorage.setItem(SPEECH_STORAGE_KEY, String(enabled)).catch((e) =>
    console.warn('Error saving speech setting:', e)
  );
}

const HINDI_NUMBERS: { [key: number]: string } = {
  0: 'शून्य',
  1: 'एक',
  2: 'दो',
  3: 'तीन',
  4: 'चार',
  5: 'पाँच',
  6: 'छह',
  7: 'सात',
  8: 'आठ',
  9: 'नौ',
  10: 'दस',
  11: 'ग्यारह',
  12: 'बारह',
  13: 'तेरह',
  14: 'चौदह',
  15: 'पंद्रह',
  16: 'सोलह',
  17: 'सत्रह',
  18: 'अठारह',
  19: 'उन्नीस',
  20: 'बीस',
  21: 'इक्कीस',
  22: 'बाइस',
  23: 'तेइस',
  24: 'चौबीस',
  25: 'पच्चीस',
  26: 'छब्बीस',
  27: 'सत्ताइस',
  28: 'अट्ठाइस',
  29: 'उनतीस',
  30: 'तीस',
  31: 'इकत्तीस',
  32: 'बत्तीस',
  33: 'तैंतीस',
  34: 'चौंतीस',
  35: 'पैंतीस',
  36: 'छत्तीस',
  37: 'सैंतीस',
  38: 'अड़तीस',
  39: 'उनतालीस',
  40: 'चालीस',
  41: 'इकतालीस',
  42: 'बयालीस',
  43: 'तैंतालीस',
  44: 'चौंतालीस',
  45: 'पैंतालीस',
  46: 'छियालीस',
  47: 'सैंतालीस',
  48: 'अड़तालीस',
  49: 'उनचास',
  50: 'पचास',
  51: 'इक्यावन',
  52: 'बावन',
  53: 'तिरपन',
  54: 'चौवन',
  55: 'पचपन',
  56: 'छप्पन',
  57: 'सत्तावन',
  58: 'अट्टावन',
  59: 'उनसठ',
  60: 'साठ',
  61: 'इक्सठ',
  62: 'बासठ',
  63: 'तिरसठ',
  64: 'चौंसठ',
  65: 'पैंसठ',
  66: 'छियासठ',
  67: 'सरसठ',
  68: 'अड़सठ',
  69: 'उनहत्तर',
  70: 'सत्तर',
  71: 'इकहत्तर',
  72: 'बहत्तर',
  73: 'तिहत्तर',
  74: 'चौहत्तर',
  75: 'पचहत्तर',
  76: 'छिहत्तर',
  77: 'सतहत्तर',
  78: 'अठहत्तर',
  79: 'उनासी',
  80: 'अस्सी',
  81: 'इक्यासी',
  82: 'बयासी',
  83: 'तिरासी',
  84: 'चौरासी',
  85: 'पचासी',
  86: 'छियासी',
  87: 'सत्तासी',
  88: 'अट्ठासी',
  89: 'नवासी',
  90: 'नब्बे',
  91: 'इक्यान्वे',
  92: 'बान्वे',
  93: 'तिरान्वे',
  94: 'चौरान्वे',
  95: 'पचान्वे',
  96: 'छियान्वे',
  97: 'सन्तान्वे',
  98: 'अट्ठान्वे',
  99: 'निन्यान्वे',
  100: 'सौ',
};

/**
 * Converts any integer number to Hindi word representation.
 * Example:
 * 10 -> "दस"
 * 1 -> "एक"
 * 105 -> "एक सौ पाँच"
 */
export function numberToHindiWord(num: number): string {
  const n = Math.floor(Math.abs(num));
  if (HINDI_NUMBERS[n] !== undefined) {
    return HINDI_NUMBERS[n];
  }

  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const remainder = n % 100;
    const hundredStr = hundreds === 1 ? 'एक सौ' : `${numberToHindiWord(hundreds)} सौ`;
    if (remainder === 0) return hundredStr;
    return `${hundredStr} ${numberToHindiWord(remainder)}`;
  }

  if (n < 100000) {
    const thousands = Math.floor(n / 1000);
    const remainder = n % 1000;
    const thousandStr = `${numberToHindiWord(thousands)} हज़ार`;
    if (remainder === 0) return thousandStr;
    return `${thousandStr} ${numberToHindiWord(remainder)}`;
  }

  return String(n);
}

/**
 * Speaks only the given quantity in Hindi text-to-speech.
 * Example: speakQuantityInHindi(10) -> Speaks "दस" (dus)
 */
export async function speakQuantityInHindi(qty: number | string): Promise<void> {
  if (!isSpeechEnabled) return;
  try {
    const num = typeof qty === 'number' ? qty : parseFloat(String(qty));
    if (isNaN(num) || num < 0) return;

    const hindiText = numberToHindiWord(Math.floor(num));
    if (!hindiText) return;

    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(hindiText);
      const webVoices = window.speechSynthesis.getVoices?.() || [];
      const webHindiVoice = webVoices.find((v) =>
        String(v.lang || '').toLowerCase().startsWith('hi')
      );
      if (webHindiVoice) {
        utterance.voice = webHindiVoice;
        utterance.lang = webHindiVoice.lang;
      } else {
        utterance.lang = 'hi-IN';
      }
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
      return;
    }

    if (!voiceLookupDone && voiceLookupPromise) {
      await voiceLookupPromise;
      voiceLookupPromise = null;
    }

    if (isCurrentlySpeaking) {
      try {
        Speech.stop();
      } catch (e) {}
      isCurrentlySpeaking = false;
    }

    isCurrentlySpeaking = true;
    Speech.speak(hindiText, {
      language: cachedHindiLang,
      ...(cachedHindiVoiceId ? { voice: cachedHindiVoiceId } : {}),
      rate: 1.15,
      pitch: 1.0,
      onStart: () => {
        isCurrentlySpeaking = true;
      },
      onDone: () => {
        isCurrentlySpeaking = false;
      },
      onStopped: () => {
        isCurrentlySpeaking = false;
      },
      onError: (e) => {
        isCurrentlySpeaking = false;
        console.log('Speech error:', e);
      },
    });
  } catch (err) {
    console.warn('speakQuantityInHindi error:', err);
  }
}
