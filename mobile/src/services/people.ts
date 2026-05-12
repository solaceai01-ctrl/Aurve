import type { Person, UnidentifiedVoice } from '../types';

export async function identifyUnknownVoice(input: {
  unidentifiedVoiceId: string;
  name: string;
  relationship?: string;
  context?: string;
}): Promise<Person> {
  // TODO: persist embedding / speaker model
  return {
    id: `person_${Date.now()}`,
    name: input.name,
    relationship: input.relationship,
    context: input.context,
    topics: [],
    conversationIds: [],
    voiceSampleIds: [input.unidentifiedVoiceId],
  };
}

export async function markVoiceIgnored(_voice: UnidentifiedVoice): Promise<void> {
  // TODO
}
