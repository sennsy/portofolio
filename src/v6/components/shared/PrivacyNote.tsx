import { ShieldCheck } from 'lucide-react';

interface PrivacyNoteProps {
  text?: string;
}

export function PrivacyNote({
  text = 'Your files stay on your device. Processing happens locally in your browser.',
}: PrivacyNoteProps) {
  return (
    <div className="inline-flex items-center gap-2 text-xs text-[var(--v6-ink-muted)]">
      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--v6-accent)]" />
      <span>{text}</span>
    </div>
  );
}
