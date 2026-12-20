import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { haptics } from '../core/platform/haptics';
import { useI18n } from '../i18n';

interface ActiveInputTarget {
  getValue: () => string;
  setValue: (next: string) => void;
  maxLength?: number;
  onEnter?: () => void;
  element: HTMLInputElement | null;
}

interface NoirKeyboardContextValue {
  isMobileMode: boolean;
  isOpen: boolean;
  openForTarget: (target: ActiveInputTarget) => void;
  closeKeyboard: () => void;
}

const NoirKeyboardContext = createContext<NoirKeyboardContextValue>({
  isMobileMode: false,
  isOpen: false,
  openForTarget: () => {},
  closeKeyboard: () => {},
});

const ALPHA_ROWS_LOWER = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'ı', 'o', 'p', 'ğ', 'ü'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ş', 'i'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', 'ö', 'ç'],
] as const;

const NUM_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['-', '/', ':', ';', '(', ')', '+', '&', '@', '?'],
  ['.', ',', '!', '_', '#', '%', '=', '*', "'"],
] as const;

function toTurkishUpper(ch: string): string {
  if (ch === 'i') return 'İ';
  if (ch === 'ı') return 'I';
  return ch.toLocaleUpperCase('tr-TR');
}

function detectMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 768
  );
}

let lastHapticTs = 0;
function triggerNonBlockingKeyHaptic(): void {
  const now = performance.now();
  if (now - lastHapticTs < 38) return;
  lastHapticTs = now;
  window.setTimeout(() => {
    haptics.tapLight();
  }, 0);
}

function flashKeyVisual(btn: HTMLButtonElement): void {
  btn.classList.add('is-pressed');
  window.setTimeout(() => {
    btn.classList.remove('is-pressed');
  }, 75);
}

export const NoirKeyboardProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { t } = useI18n();
  const [isMobileMode, setIsMobileMode] = useState<boolean>(detectMobileViewport);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [layer, setLayer] = useState<'alpha' | 'num'>('alpha');
  const [shifted, setShifted] = useState<boolean>(true);

  // Anlık (0ms) okuma için ref senkronu
  const shiftedRef = useRef<boolean>(true);
  shiftedRef.current = shifted;

  const targetRef = useRef<ActiveInputTarget | null>(null);
  const liveBufferRef = useRef<string>('');
  const liveCaretRef = useRef<number>(0);

  const backspaceHoldRef = useRef<number | null>(null);
  const backspaceIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    const onResize = () => setIsMobileMode(detectMobileViewport());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const stopBackspaceRepeat = useCallback(() => {
    if (backspaceHoldRef.current !== null) {
      window.clearTimeout(backspaceHoldRef.current);
      backspaceHoldRef.current = null;
    }
    if (backspaceIntervalRef.current !== null) {
      window.clearInterval(backspaceIntervalRef.current);
      backspaceIntervalRef.current = null;
    }
  }, []);

  const closeKeyboard = useCallback(() => {
    stopBackspaceRepeat();
    const el = targetRef.current?.element;
    targetRef.current = null;
    setIsOpen(false);
    if (el && document.activeElement === el) {
      el.blur();
    }
  }, [stopBackspaceRepeat]);

  const openForTarget = useCallback((target: ActiveInputTarget) => {
    if (!detectMobileViewport()) return;
    targetRef.current = target;
    const currentVal = target.getValue();
    liveBufferRef.current = currentVal;
    liveCaretRef.current = target.element?.selectionStart ?? currentVal.length;
    const nextShift = currentVal.length === 0;
    shiftedRef.current = nextShift;
    setShifted(nextShift);
    setLayer('alpha');
    setIsOpen(true);

    window.setTimeout(() => {
      target.element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutsidePointer = (e: PointerEvent) => {
      const node = e.target as HTMLElement | null;
      if (!node) return;
      if (
        node.closest('.noir-vk-dock') ||
        node.closest('[data-noir-input="true"]')
      ) {
        return;
      }
      closeKeyboard();
    };
    document.addEventListener('pointerdown', handleOutsidePointer);
    return () =>
      document.removeEventListener('pointerdown', handleOutsidePointer);
  }, [isOpen, closeKeyboard]);

  const insertText = useCallback((chars: string) => {
    const active = targetRef.current;
    if (!active) return;

    const el = active.element;
    // Ardışık hızlı tuşlarda React render döngüsünü beklemeden canlı tamponu kullan
    const domVal = active.getValue();
    if (domVal !== liveBufferRef.current) {
      liveBufferRef.current = domVal;
      liveCaretRef.current = el?.selectionStart ?? domVal.length;
    }

    const cur = liveBufferRef.current;
    const maxLen = active.maxLength ?? 500;
    if (cur.length >= maxLen) return;

    const start = el?.selectionStart ?? liveCaretRef.current;
    const end = el?.selectionEnd ?? start;
    const allowed = chars.slice(0, maxLen - (cur.length - (end - start)));
    const next = cur.slice(0, start) + allowed + cur.slice(end);
    const nextCaret = start + allowed.length;

    liveBufferRef.current = next;
    liveCaretRef.current = nextCaret;
    active.setValue(next);

    if (el) {
      el.value = next;
      try {
        el.setSelectionRange(nextCaret, nextCaret);
      } catch {
        // URL vb. tiplerde selectionRange desteklenmiyorsa geç
      }
    }

    triggerNonBlockingKeyHaptic();
  }, []);

  const deleteBackward = useCallback(() => {
    const active = targetRef.current;
    if (!active) return;

    const el = active.element;
    const domVal = active.getValue();
    if (domVal !== liveBufferRef.current) {
      liveBufferRef.current = domVal;
      liveCaretRef.current = el?.selectionStart ?? domVal.length;
    }

    const cur = liveBufferRef.current;
    if (cur.length === 0) {
      shiftedRef.current = true;
      setShifted(true);
      return;
    }

    const start = el?.selectionStart ?? liveCaretRef.current;
    const end = el?.selectionEnd ?? start;

    let next = cur;
    let nextCaret = start;
    if (start !== end) {
      next = cur.slice(0, start) + cur.slice(end);
    } else if (start > 0) {
      next = cur.slice(0, start - 1) + cur.slice(start);
      nextCaret = start - 1;
    }

    liveBufferRef.current = next;
    liveCaretRef.current = nextCaret;
    active.setValue(next);

    if (el) {
      el.value = next;
      try {
        el.setSelectionRange(nextCaret, nextCaret);
      } catch {
        // Yoksay
      }
    }

    if (next.length === 0) {
      shiftedRef.current = true;
      setShifted(true);
    }

    triggerNonBlockingKeyHaptic();
  }, []);

  const handlePaste = async () => {
    try {
      if (
        navigator.clipboard &&
        typeof navigator.clipboard.readText === 'function'
      ) {
        const clip = await navigator.clipboard.readText();
        if (clip) {
          insertText(clip.trim());
          shiftedRef.current = false;
          setShifted(false);
        }
      }
    } catch {
      // Pano izni reddedilirse sessizce geç
    }
  };

  const handleDone = () => {
    triggerNonBlockingKeyHaptic();
    const active = targetRef.current;
    if (active?.onEnter) {
      active.onEnter();
    }
    closeKeyboard();
  };

  const handleAlphaKeyDown = (
    ch: string,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    e.preventDefault();
    e.stopPropagation();
    flashKeyVisual(e.currentTarget);
    const out = shiftedRef.current ? toTurkishUpper(ch) : ch;
    insertText(out);
    if (shiftedRef.current) {
      shiftedRef.current = false;
      setShifted(false);
    }
  };

  const handleDirectCharDown = (
    ch: string,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    e.preventDefault();
    e.stopPropagation();
    flashKeyVisual(e.currentTarget);
    insertText(ch);
    if (shiftedRef.current) {
      shiftedRef.current = false;
      setShifted(false);
    }
  };

  const preventDockFocusSteal = (e: React.SyntheticEvent) => {
    e.preventDefault();
  };

  return (
    <NoirKeyboardContext.Provider
      value={{ isMobileMode, isOpen, openForTarget, closeKeyboard }}
    >
      <div className={isOpen ? 'noir-vk-spacer-active' : undefined}>
        {children}
      </div>

      {isOpen && (
        <aside
          className="noir-vk-dock"
          aria-label={t.keyboard.ariaLabel}
          onMouseDown={preventDockFocusSteal}
        >
          {/* Üst Mikro Araç Çubuğu */}
          <div className="noir-vk-topbar">
            <span className="noir-vk-mode">
              {layer === 'alpha' ? t.keyboard.modeAlpha : t.keyboard.modeNumeric}
            </span>
            <div className="noir-vk-top-actions">
              <button
                type="button"
                className="noir-vk-util-btn"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  void handlePaste();
                }}
              >
                {t.keyboard.pasteButton}
              </button>
              <button
                type="button"
                className="noir-vk-util-btn"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  closeKeyboard();
                }}
              >
                {t.keyboard.hideButton}
              </button>
            </div>
          </div>

          {layer === 'alpha' ? (
            <div className="noir-vk-rows">
              {/* Satır 1 (12 Tuş) */}
              <div className="noir-vk-row cols-12">
                {ALPHA_ROWS_LOWER[0].map((ch) => {
                  const out = shifted ? toTurkishUpper(ch) : ch;
                  return (
                    <button
                      key={ch}
                      type="button"
                      className="noir-vk-key"
                      onPointerDown={(e) => handleAlphaKeyDown(ch, e)}
                    >
                      {out}
                    </button>
                  );
                })}
              </div>

              {/* Satır 2 (11 Tuş) */}
              <div className="noir-vk-row cols-11">
                {ALPHA_ROWS_LOWER[1].map((ch) => {
                  const out = shifted ? toTurkishUpper(ch) : ch;
                  return (
                    <button
                      key={ch}
                      type="button"
                      className="noir-vk-key"
                      onPointerDown={(e) => handleAlphaKeyDown(ch, e)}
                    >
                      {out}
                    </button>
                  );
                })}
              </div>

              {/* Satır 3 (Shift + 9 Harf + Backspace) */}
              <div className="noir-vk-row row-shift">
                <button
                  type="button"
                  className={`noir-vk-key key-fn ${shifted ? 'is-active' : ''}`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    triggerNonBlockingKeyHaptic();
                    const next = !shiftedRef.current;
                    shiftedRef.current = next;
                    setShifted(next);
                  }}
                  aria-label="Büyük harf"
                >
                  ⇧
                </button>

                {ALPHA_ROWS_LOWER[2].map((ch) => {
                  const out = shifted ? toTurkishUpper(ch) : ch;
                  return (
                    <button
                      key={ch}
                      type="button"
                      className="noir-vk-key"
                      onPointerDown={(e) => handleAlphaKeyDown(ch, e)}
                    >
                      {out}
                    </button>
                  );
                })}

                <button
                  type="button"
                  className="noir-vk-key key-fn"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    flashKeyVisual(e.currentTarget);
                    deleteBackward();
                    stopBackspaceRepeat();
                    backspaceHoldRef.current = window.setTimeout(() => {
                      backspaceIntervalRef.current = window.setInterval(
                        deleteBackward,
                        55
                      );
                    }, 300);
                  }}
                  onPointerUp={stopBackspaceRepeat}
                  onPointerLeave={stopBackspaceRepeat}
                  onPointerCancel={stopBackspaceRepeat}
                  aria-label="Sil"
                >
                  ⌫
                </button>
              </div>
            </div>
          ) : (
            <div className="noir-vk-rows">
              <div className="noir-vk-row cols-10">
                {NUM_ROWS[0].map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    className="noir-vk-key"
                    onPointerDown={(e) => handleDirectCharDown(ch, e)}
                  >
                    {ch}
                  </button>
                ))}
              </div>

              <div className="noir-vk-row cols-10">
                {NUM_ROWS[1].map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    className="noir-vk-key"
                    onPointerDown={(e) => handleDirectCharDown(ch, e)}
                  >
                    {ch}
                  </button>
                ))}
              </div>

              <div className="noir-vk-row cols-10">
                {NUM_ROWS[2].map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    className="noir-vk-key"
                    onPointerDown={(e) => handleDirectCharDown(ch, e)}
                  >
                    {ch}
                  </button>
                ))}
                <button
                  type="button"
                  className="noir-vk-key key-fn"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    flashKeyVisual(e.currentTarget);
                    deleteBackward();
                    stopBackspaceRepeat();
                    backspaceHoldRef.current = window.setTimeout(() => {
                      backspaceIntervalRef.current = window.setInterval(
                        deleteBackward,
                        55
                      );
                    }, 300);
                  }}
                  onPointerUp={stopBackspaceRepeat}
                  onPointerLeave={stopBackspaceRepeat}
                  onPointerCancel={stopBackspaceRepeat}
                  aria-label="Sil"
                >
                  ⌫
                </button>
              </div>
            </div>
          )}

          {/* Alt Komut Satırı: 123/ABC | , | BOŞLUK | . | TAMAM */}
          <div className="noir-vk-bottom-row">
            <button
              type="button"
              className="noir-vk-key key-fn"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                flashKeyVisual(e.currentTarget);
                triggerNonBlockingKeyHaptic();
                setLayer((l) => (l === 'alpha' ? 'num' : 'alpha'));
              }}
            >
              {layer === 'alpha' ? '123' : 'ABC'}
            </button>

            <button
              type="button"
              className="noir-vk-key"
              onPointerDown={(e) => handleDirectCharDown(',', e)}
            >
              ,
            </button>

            <button
              type="button"
              className="noir-vk-key key-space"
              onPointerDown={(e) => handleDirectCharDown(' ', e)}
            >
              <span className="space-hairline" />
            </button>

            <button
              type="button"
              className="noir-vk-key"
              onPointerDown={(e) => handleDirectCharDown('.', e)}
            >
              .
            </button>

            <button
              type="button"
              className="noir-vk-key key-enter"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                flashKeyVisual(e.currentTarget);
                handleDone();
              }}
            >
              {t.keyboard.doneButton}
            </button>
          </div>
        </aside>
      )}
    </NoirKeyboardContext.Provider>
  );
};

interface NoirInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'onChange' | 'value'
  > {
  value: string;
  onValueChange: (next: string) => void;
  onEnterKey?: () => void;
}

/**
 * Telefonda işletim sistemi klavyesini bastıran (inputMode="none") ve
 * HabTrack'in minimalist Noir klavyesini açan ortak metin giriş bileşeni.
 */
export const NoirInput: React.FC<NoirInputProps> = ({
  value,
  onValueChange,
  onEnterKey,
  onFocus,
  onKeyDown,
  maxLength,
  ...rest
}) => {
  const { isMobileMode, openForTarget } = useContext(NoirKeyboardContext);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const latestValueRef = useRef<string>(value);
  latestValueRef.current = value;

  const latestOnChangeRef = useRef(onValueChange);
  latestOnChangeRef.current = onValueChange;

  const latestOnEnterRef = useRef(onEnterKey);
  latestOnEnterRef.current = onEnterKey;

  useEffect(() => {
    if (rest.autoFocus && isMobileMode && inputRef.current) {
      inputRef.current.focus();
      openForTarget({
        getValue: () => latestValueRef.current,
        setValue: (next) => {
          latestValueRef.current = next;
          latestOnChangeRef.current(next);
        },
        maxLength,
        onEnter: () => latestOnEnterRef.current?.(),
        element: inputRef.current,
      });
    }
  }, [rest.autoFocus, isMobileMode, maxLength, openForTarget]);

  return (
    <input
      {...rest}
      ref={inputRef}
      data-noir-input="true"
      value={value}
      maxLength={maxLength}
      inputMode={isMobileMode ? 'none' : rest.inputMode}
      onChange={(e) => {
        latestValueRef.current = e.target.value;
        onValueChange(e.target.value);
      }}
      onFocus={(e) => {
        openForTarget({
          getValue: () => latestValueRef.current,
          setValue: (next) => {
            latestValueRef.current = next;
            latestOnChangeRef.current(next);
          },
          maxLength,
          onEnter: () => latestOnEnterRef.current?.(),
          element: inputRef.current,
        });
        onFocus?.(e);
      }}
      onClick={() => {
        if (isMobileMode) {
          openForTarget({
            getValue: () => latestValueRef.current,
            setValue: (next) => {
              latestValueRef.current = next;
              latestOnChangeRef.current(next);
            },
            maxLength,
            onEnter: () => latestOnEnterRef.current?.(),
            element: inputRef.current,
          });
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && onEnterKey) {
          onEnterKey();
        }
        onKeyDown?.(e);
      }}
    />
  );
};
