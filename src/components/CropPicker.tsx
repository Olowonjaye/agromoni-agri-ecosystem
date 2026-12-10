import { useState, useRef, useEffect } from "react";
import { X } from "@phosphor-icons/react";
import { CROPS } from "../types";
import { inputCls } from "./Shell";

/* ─── helpers ─────────────────────────────────────────────────── */
function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/* ─── CropSelect ──────────────────────────────────────────────── */
interface CropSelectProps {
  id: string;
  value: string;
  onChange: (next: string) => void;
  options?: readonly string[];
  allowAll?: boolean;
  allLabel?: string;
}

export function CropSelect({
  id,
  value,
  onChange,
  options,
  allowAll,
  allLabel = "All produce",
}: CropSelectProps) {
  const list = options ?? CROPS;
  const isCustom = value !== "" && !list.includes(value) && !(allowAll && value === "all");
  const [showInput, setShowInput] = useState(isCustom);
  const [draft, setDraft] = useState(isCustom ? value : "");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showInput && inputRef.current) {
      inputRef.current.focus();
    }
  }, [showInput]);

  const commit = () => {
    const trimmed = draft.trim();
    if (trimmed) {
      const final = capitalize(trimmed);
      onChange(final);
      setShowInput(false);
    }
  };

  return (
    <div>
      <select
        id={id}
        className={inputCls}
        value={showInput ? "__other__" : value}
        onChange={(e) => {
          const v = e.target.value;
          if (v === "__other__") {
            setShowInput(true);
            setDraft("");
          } else {
            setShowInput(false);
            onChange(v);
          }
        }}
      >
        {allowAll ? <option value="all">{allLabel}</option> : null}
        {isCustom && !showInput ? (
          <option value={value}>{value}</option>
        ) : null}
        {list.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
        <option value="__other__">Other…</option>
      </select>
      {showInput ? (
        <input
          ref={inputRef}
          className={`${inputCls} mt-2`}
          placeholder="Enter produce name"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            }
            if (e.key === "Escape") {
              setShowInput(false);
              setDraft("");
            }
          }}
        />
      ) : null}
    </div>
  );
}

/* ─── CropChips ───────────────────────────────────────────────── */
interface CropChipsProps {
  value: string[];
  onChange: (next: string[]) => void;
}

export function CropChips({ value, onChange }: CropChipsProps) {
  const [showInput, setShowInput] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showInput && inputRef.current) {
      inputRef.current.focus();
    }
  }, [showInput]);

  const toggle = (crop: string) => {
    if (value.includes(crop)) {
      onChange(value.filter((c) => c !== crop));
    } else {
      onChange([...value, crop]);
    }
  };

  const addCustom = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    const final = capitalize(trimmed);
    if (!value.some((c) => c.toLowerCase() === final.toLowerCase())) {
      onChange([...value, final]);
    }
    setDraft("");
    setShowInput(false);
  };

  const customValues = value.filter((v) => !CROPS.includes(v as (typeof CROPS)[number]));

  return (
    <div className="flex flex-wrap gap-1.5">
      {CROPS.map((crop) => {
        const active = value.includes(crop);
        return (
          <button
            key={crop}
            type="button"
            aria-pressed={active}
            onClick={() => toggle(crop)}
            className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold transition ${
              active
                ? "border-leaf bg-leaf text-white"
                : "border-line bg-surface text-muted-ink hover:border-leaf/40 hover:text-ink"
            }`}
          >
            {crop}
          </button>
        );
      })}
      {customValues.map((crop) => (
        <span
          key={crop}
          className="inline-flex items-center gap-1 rounded-full border border-leaf bg-leaf/10 px-3 py-1.5 text-[13px] font-semibold text-ink"
        >
          {crop}
          <button
            type="button"
            aria-label={`Remove ${crop}`}
            onClick={() => onChange(value.filter((c) => c !== crop))}
            className="ml-0.5 rounded-full p-0.5 text-leaf hover:bg-leaf/20"
          >
            <X size={12} weight="bold" />
          </button>
        </span>
      ))}
      {showInput ? (
        <input
          ref={inputRef}
          className="rounded-full border border-line bg-surface px-3 py-1.5 text-[13px] font-semibold outline-none focus:border-leaf"
          placeholder="e.g. Sorghum"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={addCustom}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustom();
            }
            if (e.key === "Escape") {
              setShowInput(false);
              setDraft("");
            }
          }}
        />
      ) : (
        <button
          type="button"
          onClick={() => setShowInput(true)}
          className="rounded-full border border-dashed border-line px-3 py-1.5 text-[13px] font-semibold text-muted-ink hover:border-leaf/50 hover:text-ink transition"
        >
          + Other
        </button>
      )}
    </div>
  );
}
