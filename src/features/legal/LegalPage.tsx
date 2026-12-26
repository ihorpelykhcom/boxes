import { ArrowLeft, Mail, Moon, ShieldCheck, Sun } from 'lucide-react';
import { Button } from '../../shared/ui/button.tsx';
import { LEGAL_DOCUMENTS, LEGAL_DOC_LIST, type LegalDocType } from './legalData.ts';

interface LegalPageProps {
  type: LegalDocType;
  dark: boolean;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
}

export function LegalPage({ type, dark, onToggleTheme, onNavigate }: LegalPageProps) {
  const doc = LEGAL_DOCUMENTS[type];

  return (
    <div className="flex min-h-dvh w-full flex-col bg-background text-foreground">
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur sm:px-6">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onNavigate('/')}
            className="gap-1.5 text-xs"
          >
            <ArrowLeft className="size-3.5" />
            Назад до сітки
          </Button>
          <span className="hidden h-4 w-px bg-border sm:inline-block" />
          <span className="hidden text-xs font-medium text-muted-foreground sm:inline-block">
            Boxes
          </span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={onToggleTheme}
          aria-label="Змінити тему"
        >
          {dark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
        </Button>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
        <nav aria-label="Юридичні документи Boxes" className="flex flex-wrap items-center gap-1.5">
          {LEGAL_DOC_LIST.map((item) => (
            <button
              key={item.type}
              type="button"
              onClick={() => onNavigate(item.path)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                item.type === type
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-card text-muted-foreground hover:text-foreground'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <article className="flex flex-col gap-8 rounded-2xl border border-border bg-card p-5 sm:p-8">
          <header className="flex flex-col gap-3 border-b border-border pb-6">
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5 text-primary" />
              <span>Оновлено: {doc.updatedAt}</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{doc.title}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {doc.summary}
            </p>
          </header>

          <div className="flex flex-col gap-8">
            {doc.sections.map((section) => (
              <section key={section.id} id={section.id} className="flex flex-col gap-3">
                <h2 className="text-lg font-semibold">{section.title}</h2>
                {section.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                    {p}
                  </p>
                ))}
                {section.bullets && (
                  <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                    {section.bullets.map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5 text-xs text-muted-foreground sm:text-sm">
            <span>© {new Date().getFullYear()} Ігор Пелих · boxes.ihorpelykh.com</span>
            <a
              href="mailto:hello@ihorpelykh.com"
              className="inline-flex items-center gap-1.5 font-medium text-foreground underline-offset-4 hover:underline"
            >
              <Mail className="size-3.5" />
              <span>hello@ihorpelykh.com</span>
            </a>
          </footer>
        </article>
      </main>
    </div>
  );
}
