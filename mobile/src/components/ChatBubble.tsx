import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import type { ChatRole } from '../types';

type Props = {
  role: ChatRole;
  text: string;
  timeLabel: string;
  sourceCitation?: string;
};

export function ChatBubble({ role, text, timeLabel, sourceCitation }: Props) {
  const isUser = role === 'user';
  return (
    <View style={[styles.wrap, isUser ? styles.alignEnd : styles.alignStart]}>
      <View style={[styles.bubble, isUser ? styles.user : styles.ai]}>
        <Text style={[styles.text, isUser ? styles.textUser : styles.textAi]}>{text}</Text>
        {!isUser && sourceCitation ? (
          <Text style={styles.citation}>{sourceCitation}</Text>
        ) : null}
      </View>
      <Text style={styles.time}>{timeLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    maxWidth: '92%',
    marginBottom: 10,
  },
  alignStart: { alignSelf: 'flex-start' },
  alignEnd: { alignSelf: 'flex-end' },
  bubble: {
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  user: {
    backgroundColor: colors.text,
    borderBottomRightRadius: 4,
  },
  ai: {
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 4,
  },
  text: {
    fontSize: 15,
    lineHeight: 21,
  },
  textUser: { color: colors.background },
  textAi: { color: colors.text },
  citation: {
    marginTop: 8,
    fontSize: 11,
    lineHeight: 16,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  time: {
    marginTop: 4,
    fontSize: 11,
    color: colors.textMuted,
    alignSelf: 'flex-end',
  },
});
