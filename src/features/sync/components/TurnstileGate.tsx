import { useEffect, useRef, useState } from 'react';

interface TurnstileGateProps {
  siteKey: string;
  dark: boolean;
  onToken: (token: string) => void;
  onNavigate?: (path: string) => void;
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme: 'light' | 'dark';
          appearance?: 'always' | 'execute' | 'interaction-only';
          callback: (token: string) => void;
          'before-interactive-callback'?: () => void;
          'after-interactive-callback'?: () => void;
          'error-callback'?: () => void;
        }
      ) => string;
      remove?: (id: string) => void;
    };
  }
}

export function TurnstileGate({ siteKey, dark, onToken, onNavigate }: TurnstileGateProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [needsInteraction, setNeedsInteraction] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const mount = () => {
      if (cancelled || !containerRef.current || !window.turnstile) return;
      if (widgetIdRef.current && window.turnstile.remove) {
        window.turnstile.remove(widgetIdRef.current);
      }
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        theme: dark ? 'dark' : 'light',
        appearance: 'interaction-only',
        callback: (token) => {
          if (!cancelled) {
            setNeedsInteraction(false);
            onToken(token);
          }
        },
        'before-interactive-callback': () => {
          if (!cancelled) setNeedsInteraction(true);
        },
        'after-interactive-callback': () => {
          if (!cancelled) setNeedsInteraction(false);
        },
      });
    };

    const existing = document.querySelector('script[data-turnstile="true"]') as HTMLScriptElement | null;
    if (window.turnstile) {
      mount();
    } else if (existing) {
      existing.addEventListener('load', mount, { once: true });
    } else {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.dataset.turnstile = 'true';
      script.addEventListener('load', mount, { once: true });
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile?.remove) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [dark, onToken, siteKey]);

  return (
    <div
      className={
        needsInteraction
          ? 'fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-xs p-4'
          : 'pointer-events-none fixed bottom-2 right-2 z-50 opacity-0'
      }
      aria-hidden={!needsInteraction}
    >
      <div
        className={
          needsInteraction
            ? 'flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-6 py-5 shadow-sm'
            : ''
        }
      >
        {needsInteraction && (
          <div className="text-center">
            <div className="text-sm font-semibold tracking-tight">Підтвердження</div>
            <div className="mt-1 text-xs text-muted-foreground">
              Швидка перевірка від ботів перед підключенням
            </div>
          </div>
        )}
        <div ref={containerRef} />
        {needsInteraction && onNavigate && (
          <nav aria-label="Юридичні посилання" className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground">
            <button type="button" onClick={() => onNavigate('/privacy')} className="hover:text-foreground">Конфіденційність</button>
            <button type="button" onClick={() => onNavigate('/terms')} className="hover:text-foreground">Умови</button>
            <button type="button" onClick={() => onNavigate('/cookies')} className="hover:text-foreground">Cookies</button>
          </nav>
        )}
      </div>
    </div>
  );
}
