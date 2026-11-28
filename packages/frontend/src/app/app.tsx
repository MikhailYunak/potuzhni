import { Loader2, Terminal } from 'lucide-react';
import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import remarkGfm from 'remark-gfm';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import {
  type BusinessModelSummary,
  listBusinessModels,
  type RunBusinessModelResult,
  runBusinessModel,
} from '@/lib/api';
import { cn } from '@/lib/utils';

export function App() {
  const [models, setModels] = useState<BusinessModelSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RunBusinessModelResult | null>(null);

  useEffect(() => {
    listBusinessModels()
      .then((list) => {
        setModels(list);
        setSelectedId(list[0]?.id ?? null);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  async function handleRun() {
    if (!selectedId || !input.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await runBusinessModel(selectedId, input.trim());
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen">
      <header className="retro-grid relative overflow-hidden border-b border-border px-6 py-14 sm:px-10">
        <div className="relative mx-auto max-w-3xl text-center">
          <Badge variant="outline" className="font-mono text-accent">
            <Terminal className="mr-1.5" />
            STRATEGY AGENT · v0.1
          </Badge>
          <h1 className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Your AI co-strategist,
            <br />
            <span className="text-primary">on tap.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm text-muted-foreground sm:text-base">
            Pick a business model, describe your situation, and let the agent
            walk through discovery, risk, and recommendations — step by step.
          </p>
        </div>
      </header>

      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-10 sm:px-10">
        <section className="flex flex-col gap-3">
          <h2 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            01 — Business model
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {models.map((model) => (
              <button
                key={model.id}
                type="button"
                onClick={() => setSelectedId(model.id)}
                className={cn(
                  'rounded-lg border bg-card p-4 text-left transition-colors',
                  selectedId === model.id
                    ? 'border-primary shadow-[0_0_0_1px_rgba(124,58,237,0.5),0_0_24px_-6px_rgba(124,58,237,0.6)]'
                    : 'border-border hover:border-accent/50',
                )}
              >
                <p className="font-semibold text-foreground">{model.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {model.description}
                </p>
              </button>
            ))}
            {models.length === 0 && !error && (
              <p className="text-sm text-muted-foreground">
                Loading business models…
              </p>
            )}
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            02 — Describe your situation
          </h2>
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="E.g. We run a 40-truck logistics fleet in Finland and want to rethink our strategy…"
            rows={5}
          />
          <Button
            onClick={handleRun}
            disabled={loading || !selectedId || !input.trim()}
            className="self-start"
          >
            {loading && <Loader2 className="animate-spin" />}
            {loading ? 'Running agent…' : 'Run analysis'}
          </Button>
        </section>

        {error && (
          <Card className="border-destructive/40 bg-destructive/10">
            <CardContent className="pt-5 text-sm text-destructive-foreground">
              {error}
            </CardContent>
          </Card>
        )}

        {result && (
          <section className="flex flex-col gap-3">
            <h2 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              03 — {result.businessModelName} roadmap
            </h2>
            <div className="flex flex-col gap-4">
              {result.steps.map((step, i) => (
                <Card key={step.stepId}>
                  <CardHeader className="flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-base">{step.stepName}</CardTitle>
                    <Badge className="font-mono">
                      STEP {String(i + 1).padStart(2, '0')}
                    </Badge>
                  </CardHeader>
                  <CardContent>
                    <div
                      className={cn(
                        'prose prose-invert prose-sm max-w-none rounded-md border border-border bg-muted/60 p-4',
                        'prose-headings:font-sans prose-headings:text-foreground',
                        'prose-p:text-foreground/90 prose-strong:text-foreground prose-li:text-foreground/90',
                        'prose-a:text-primary prose-code:text-accent prose-blockquote:text-muted-foreground prose-blockquote:border-primary/40',
                        'prose-hr:border-border prose-th:text-foreground prose-td:text-foreground/80 prose-thead:border-border prose-tr:border-border',
                      )}
                    >
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        rehypePlugins={[rehypeRaw]}
                      >
                        {step.output}
                      </ReactMarkdown>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-border px-6 py-6 text-center font-mono text-xs text-muted-foreground sm:px-10">
        built for Prompt Strategy Hackathon · Aaltoes
      </footer>
    </div>
  );
}

export default App;
