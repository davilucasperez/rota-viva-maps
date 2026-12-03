const MALE_VOICE_KEYWORDS = [
  'daniel',
  'antonio',
  'antônio',
  'felipe',
  'henrique',
  'fabio',
  'fábio',
  'humberto',
  'nicolau',
  'julio',
  'júlio',
  'donato',
  'valerio',
  'valério',
  'ricardo',
  'cristiano',
  'duarte',
  'tiago',
  'pedro',
  'male',
  'homem',
  'masculino',
];

const FEMALE_VOICE_KEYWORDS = [
  'francisca',
  'maria',
  'thalita',
  'luciana',
  'camila',
  'vitoria',
  'vitória',
  'leticia',
  'letícia',
  'fernanda',
  'giovanna',
  'manuela',
  'yara',
  'brenda',
  'elza',
  'raquel',
  'joana',
  'catarina',
  'ines',
  'inês',
  'lela',
  'female',
  'mulher',
  'feminino',
  'pt-br-x-afs',
];

function scorePtBrVoice(voice: SpeechSynthesisVoice): number {
  const name = voice.name.toLowerCase();
  const uri = (voice.voiceURI || '').toLowerCase();
  const lang = voice.lang.replace('_', '-').toLowerCase();

  let score = 0;

  if (lang === 'pt-br') {
    score += 300;
  } else if (lang.startsWith('pt')) {
    score += 100;
  } else {
    return -10000;
  }

  const isMale = MALE_VOICE_KEYWORDS.some(
    (kw) => name.includes(kw) || uri.includes(kw)
  );
  if (isMale) {
    score -= 2000;
  }

  const isGoogle = name.includes('google') || uri.includes('google');
  if (isGoogle && !isMale) {
    // "Google português do Brasil" is Google's female pt-BR voice
    score += 1200;
  }

  const isFemale = FEMALE_VOICE_KEYWORDS.some(
    (kw) => name.includes(kw) || uri.includes(kw)
  );
  if (isFemale) {
    score += 600;
  }

  if (name.includes('natural') || name.includes('neural')) {
    score += 80;
  }

  return score;
}

export function pickGoogleFemalePtBrVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;

  let bestVoice: SpeechSynthesisVoice | null = null;
  let bestScore = -Infinity;

  for (const voice of voices) {
    const score = scorePtBrVoice(voice);
    if (score > bestScore) {
      bestScore = score;
      bestVoice = voice;
    }
  }

  return bestScore > -5000 ? bestVoice : null;
}

export function speakPtBrWithGoogleFemale(
  text: string,
  cachedVoice?: SpeechSynthesisVoice | null,
  options?: {queue?: boolean}
): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }

  if (!options?.queue) {
    window.speechSynthesis.cancel();
  }
  const utterance = new SpeechSynthesisUtterance(text);

  const voice =
    cachedVoice ?? pickGoogleFemalePtBrVoice(window.speechSynthesis.getVoices());
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = 'pt-BR';
  }

  utterance.rate = 1.03;
  utterance.pitch = 1.0;
  window.speechSynthesis.speak(utterance);
  return voice;
}

