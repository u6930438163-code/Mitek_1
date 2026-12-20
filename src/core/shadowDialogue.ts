import {prepareA101, isChatCheck, partitionMessage} from './a101Communication';
import {A98_OMEGA_MODEL_ID, runA98OmegaInference} from './a98OmegaEngine';
import type {NikolaChatMessage, ChatRichWidget} from '../types/transmission';

type Turn = Pick<NikolaChatMessage,'role'|'content'>;
export const FALLBACK_ALGORITHM = 'disabled';
export function shadowDialogue(prompt: string, turns: Turn[] = [], infer = runA98OmegaInference) {
  const {partition, history} = prepareA101(prompt, turns.slice(-40).map(t => ({role:t.role,content:t.content.slice(0,2000)})));
  const reply = (responseContent: string, usedFallback: boolean, widget?: ChatRichWidget) => ({
    responseContent, partition, usedFallback, widget,
    model: A98_OMEGA_MODEL_ID,
  });
  try {
    const result = infer({ userPrompt: prompt, conversationHistory: history });
    if (result.responseContent.trim()) return reply(result.responseContent + '\n\nSilnik: ' + A98_OMEGA_MODEL_ID + ' (rdzeń zgodności A97)', false, result.widget);
  } catch {
    return reply('Błąd wykonania A98. Nie uruchomiono silnika zastępczego.',false);
  }
  return reply('A98 nie wygenerował odpowiedzi na tę wiadomość. Nie uruchomiono silnika zastępczego.',false);
}

export function checkShadowDialogue() {
  const probe = shadowDialogue('Ile to 123 + 456?');
  const p = partitionMessage('Czat czat Shadow').partition;
  const ok = probe.responseContent.includes('579') && probe.model === A98_OMEGA_MODEL_ID &&
    p.x === 2 && p.s === 97 && p.y === 95;
  return {ok, summary: ok
    ? 'Test czatu przeszedł. ' + probe.model + ' obliczył 123 + 456 = 579. A101 rozpoznał 2 różne słowa w 3 tokenach. Możesz wrócić do rozmowy. Test nie wymagał powłoki Linux.'
    : 'Test A101 lub A98 nie przeszedł. Nie zmieniono danych rozmowy.'};
}
export {isChatCheck};
