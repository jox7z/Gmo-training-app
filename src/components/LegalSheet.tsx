import { View } from 'react-native';

import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { LEGAL_DOCS, LEGAL_UPDATED, type LegalDocId } from '@/lib/legalDocs';
import { spacing } from '@/theme/tokens';

interface Props {
  /** null = cerrada. */
  doc: LegalDocId | null;
  onClose: () => void;
}

export function LegalSheet({ doc, onClose }: Props) {
  const content = doc ? LEGAL_DOCS[doc] : null;
  return (
    <Sheet
      visible={content !== null}
      onClose={onClose}
      title={content?.title}
      subtitle={`Actualizado el ${LEGAL_UPDATED}`}
      maxHeightRatio={0.9}
      scroll
    >
      {content?.sections.map((section) => (
        <View key={section.title} style={{ gap: spacing.xs }}>
          <Text weight="bold">{section.title}</Text>
          <Text tone="secondary">{section.body}</Text>
        </View>
      ))}
    </Sheet>
  );
}
