import React, { useRef, useEffect } from 'react';
import {
  View,
  FlatList,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { TranscriptEntry } from '@/types';
import { Colors, Typography, Spacing, Radii } from '@/constants/theme';
import { formatDuration } from '@/utils/formatters';

interface ConversationViewProps {
  transcript: TranscriptEntry[];
  aiName: string;
  userName: string;
  elapsedSeconds: number;
  onClose: () => void;
}

function MessageBubble({ entry, aiName, userName }: { entry: TranscriptEntry; aiName: string; userName: string }) {
  const isUser = entry.role === 'user';
  return (
    <View style={[styles.msgRow, isUser ? styles.userRow : styles.aiRow]}>
      {!isUser && (
        <View style={styles.roleTag}>
          <Text style={styles.roleTagText}>{aiName[0]}</Text>
        </View>
      )}
      <View style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}>
        <Text style={styles.sender}>{isUser ? userName : aiName}</Text>
        <Text style={styles.msgText}>{entry.text}</Text>
        <Text style={styles.msgTime}>
          {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    </View>
  );
}

export default function ConversationView({
  transcript, aiName, userName, elapsedSeconds, onClose,
}: ConversationViewProps) {
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    if (transcript.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [transcript.length]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Live Transcript</Text>
        <Text style={styles.timer}>{formatDuration(elapsedSeconds)}</Text>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Text style={styles.closeText}>↓ Call View</Text>
        </TouchableOpacity>
      </View>

      {transcript.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Conversation will appear here…</Text>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={transcript}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <MessageBubble entry={item} aiName={aiName} userName={userName} />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bgDark },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.bgCard,
  },
  title: { flex: 1, color: Colors.textPrimary, fontWeight: Typography.semibold, fontSize: Typography.base },
  timer: { color: Colors.callGreen, fontSize: Typography.sm, fontWeight: Typography.medium },
  closeBtn: { marginLeft: Spacing.md, paddingHorizontal: Spacing.sm, paddingVertical: 4, backgroundColor: Colors.bgSurface, borderRadius: Radii.full },
  closeText: { color: Colors.textSecondary, fontSize: Typography.xs },
  list: { padding: Spacing.base, gap: Spacing.md },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: Colors.textTertiary, fontSize: Typography.base },
  msgRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-end' },
  userRow: { flexDirection: 'row-reverse' },
  aiRow: {},
  roleTag: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primaryGhost, alignItems: 'center', justifyContent: 'center' },
  roleTagText: { color: Colors.primary, fontSize: Typography.sm, fontWeight: Typography.bold },
  bubble: { maxWidth: '75%', borderRadius: Radii.lg, padding: Spacing.md, gap: 3 },
  userBubble: { backgroundColor: Colors.primary, borderBottomRightRadius: Radii.sm },
  aiBubble: { backgroundColor: Colors.bgSurface, borderBottomLeftRadius: Radii.sm },
  sender: { fontSize: Typography.xs, color: 'rgba(255,255,255,0.55)', fontWeight: Typography.medium },
  msgText: { color: Colors.textPrimary, fontSize: Typography.base, lineHeight: 21 },
  msgTime: { fontSize: Typography.xs - 1, color: 'rgba(255,255,255,0.35)', alignSelf: 'flex-end' },
});
