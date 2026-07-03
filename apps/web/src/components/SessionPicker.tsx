import type { SessionSummary } from '@oche/shared';
import { TabStrip } from '@/components/motion/TabStrip';

export function SessionPicker({
  sessions,
  selectedId,
  onSelect,
}: {
  sessions: SessionSummary[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <TabStrip
      className="mb-6"
      ariaLabel="Active sessions"
      activeId={selectedId}
      onSelect={onSelect}
      items={sessions.map((s) => ({ id: s.id, label: s.title }))}
    />
  );
}
