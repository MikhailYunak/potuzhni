import type { DeepAnalysis } from '@org/contracts';
import { Loader2, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { requestDeepAnalysis, useBusinessProfile } from '@/lib/analysis-api';
import { cn } from '@/lib/utils';
import { formatDate } from '../map/format';
import { Eyebrow } from './run-results';

const FIT_TONE: Record<DeepAnalysis['fit'], string> = {
  strong: 'bg-emerald-400/15 text-emerald-300',
  possible: 'bg-amber-400/15 text-amber-300',
  weak: 'bg-muted text-muted-foreground',
};

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-col gap-1">
      <Eyebrow>{title}</Eyebrow>
      <ul className="flex list-disc flex-col gap-1 pl-4 text-sm">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/**
 * On-demand deep analysis of one forecast for the user's business, by the
 * stronger model. It reads only the run's records and the description.
 */
export function DeepAnalysisPanel({
  runId,
  forecastId,
}: {
  runId: string;
  forecastId: string;
}) {
  const [profile, setProfile] = useBusinessProfile();
  const [draft, setDraft] = useState(profile);
  const [analysis, setAnalysis] = useState<DeepAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A different forecast starts empty.
  useEffect(() => {
    setAnalysis(null);
    setError(null);
  }, [runId, forecastId]);

  const run = async () => {
    setProfile(draft);
    setLoading(true);
    setError(null);
    try {
      setAnalysis(await requestDeepAnalysis(runId, forecastId, draft));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="flex flex-col gap-3 rounded-md border border-accent/30 bg-accent/5 p-3">
      <div className="flex items-center justify-between gap-2">
        <Eyebrow>Deep analysis for your business</Eyebrow>
        {analysis && (
          <span className="font-mono text-[10px] text-muted-foreground">
            {analysis.model}
          </span>
        )}
      </div>
      {!analysis && (
        <>
          <Textarea
            rows={3}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="What you sell, capacity, regions, contract sizes and forms you take on…"
            className="text-sm"
          />
          <Button
            size="sm"
            className="self-start"
            onClick={run}
            disabled={loading || draft.trim().length < 10}
          >
            {loading ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {loading ? 'Analysing…' : 'Deep analysis'}
          </Button>
        </>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
      {analysis && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Badge className={cn(FIT_TONE[analysis.fit])}>
              Fit: {analysis.fit}
            </Badge>
          </div>
          <p className="text-sm">{analysis.summary}</p>
          <List title="Why" items={analysis.reasons} />
          <List title="Risks" items={analysis.risks} />
          {analysis.actions.length > 0 && (
            <div className="flex flex-col gap-1">
              <Eyebrow>Next steps</Eyebrow>
              <ol className="flex list-decimal flex-col gap-1 pl-4 text-sm">
                {analysis.actions.map((a) => (
                  <li key={a.action}>
                    {a.action}
                    {a.by && (
                      <span className="ml-1 font-mono text-xs text-muted-foreground">
                        by {formatDate(a.by)}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          )}
          <List title="Find out" items={analysis.questions} />
          <Button
            size="sm"
            variant="ghost"
            className="self-start"
            onClick={() => setAnalysis(null)}
          >
            Change the description
          </Button>
        </div>
      )}
    </section>
  );
}
