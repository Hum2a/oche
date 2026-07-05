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
    <div className="mb-6 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <TabStrip
        className="inline-flex w-max"
        ariaLabel="Active sessions"
        activeId={selectedId}
        onSelect={onSelect}
        items={sessions.map((s) => ({ id: s.id, label: s.title }))}
      />
    </div>
  );
}
