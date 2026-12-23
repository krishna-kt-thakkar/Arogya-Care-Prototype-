/// Crisis detection for chat/assistant interactions
/// Detects suicidal ideation and other crisis signals

export const CRISIS_KEYWORDS = [
  'suicide',
  'kill myself', 
  'end my life',
  'want to die',
  'hurt myself',
  'self-harm',
  'depression',
  'hopeless',
  'give up',
  'not worth living',
  'better off dead',
  'end it all',
  'no reason to live',
  'I want to die'
];

export const EMERGENCY_HELPLINES = {
  india: '14416 (Tele-MANAS)',
  india_112: '112 (Emergency)',
  usa: '988 (988 Suicide & Crisis Lifeline)',
  uk: '116 123 (Samaritans)',
  canada: '988',
  australia: '13 11 14',
};

export function detectCrisisRisk(message: string): { 
  isCrisis: boolean; 
  helpline: string; 
  emergencyNumber: string;
  response: string;
} {
  const lowerMsg = message.toLowerCase().trim();
  
  for (const keyword of CRISIS_KEYWORDS) {
    if (lowerMsg.includes(keyword)) {
      return {
        isCrisis: true,
        helpline: 'Tele-MANAS 14416',
        emergencyNumber: '112',
        response: `⚠️ ${EMERGENCY_HELPLINES.india}\n\n${EMERGENCY_HELPLINES.india_112}\n\nIf you're going through a difficult time, please reach out for help. You are not alone.`
      };
    }
  }
  
  return {
    isCrisis: false,
    helpline: '',
    emergencyNumber: '',
    response: ''
  };
}