import { useEffect, useRef } from 'react';

interface TurnstileGateProps {
  siteKey: string;
  dark: boolean;
  onToken: (token: string) => void;
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme: 'light' | 'dark';
          callback: (token: string) => void;
          'error-callback'?: () => void;
        }
      ) => string;
      remove?: (id: string) => void;
    };
  }
}

export function TurnstileGate({ siteKey, dark, onToken }: TurnstileGateProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);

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
        callback: (token) => {
          if (!cancelled) onToken(token);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-sm p-4">
      <div className="flex flex-col items-center gap-4 rounded-xl border border-border bg-card px-6 py-5 shadow-sm">
        <div className="text-center">
          <div className="text-sm font-semibold tracking-tight">Перевірка перед підключенням</div>
          <div className="mt-1 text-xs text-muted-foreground">
            Захист спільної сітки від ботів (Cloudflare Turnstile)
          </div>
        </div>
        <div ref={containerRef} />
      </div>
    </div>
  );
}
