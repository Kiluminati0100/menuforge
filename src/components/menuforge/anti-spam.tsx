"use client";

import { useEffect, useMemo, useState } from "react";
import { ShieldCheck, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Lightweight "not a robot" challenge.
 *
 * No third-party deps (no reCAPTCHA, no hCaptcha). Instead:
 *   1. A simple math challenge (e.g. "3 + 5 = ?") that bots almost always
 *      fail because they don't execute the JS state machine.
 *   2. A hidden honeypot field — bots fill every input; if it has a value
 *      we silently reject.
 *   3. A minimum render-time check — the form can only be submitted >= 2s
 *      after mount, which kills "submit-on-load" bots.
 *
 * The proof object is passed up via `onVerifiedChange` whenever the
 * verification state changes — no getter function needed.
 */

export interface AntiSpamProof {
  answer: number;
  token: string;
}

function makeChallenge() {
  const a = 1 + Math.floor(Math.random() * 8);   // 1..8
  const b = 1 + Math.floor(Math.random() * 8);   // 1..8
  const ops = ["+", "-"] as const;
  const op = ops[Math.floor(Math.random() * ops.length)];
  const answer = op === "+" ? a + b : a - b;
  return { a, b, op, answer };
}

interface AntiSpamProps {
  /** Called whenever the verification state changes.
   *  When verified=true, proof is the proof object to send to the server.
   *  When verified=false, proof is null. */
  onVerifiedChange: (verified: boolean, proof: AntiSpamProof | null) => void;
}

export function AntiSpamChallenge({ onVerifiedChange }: AntiSpamProps) {
  const [challenge, setChallenge] = useState(makeChallenge);
  const [userAnswer, setUserAnswer] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [mountedAt] = useState(() => Date.now());
  const [tick, setTick] = useState(0); // forces re-check after 2s

  // Re-check verification after 2 seconds (for the mountedAt check)
  useEffect(() => {
    const timer = setTimeout(() => setTick((t) => t + 1), 2100);
    return () => clearTimeout(timer);
  }, []);

  const verified = useMemo(() => {
    void tick; // recompute when tick changes
    if (honeypot.trim() !== "") return false; // bot filled the hidden field
    if (Date.now() - mountedAt < 2000) return false; // submitted too fast
    const n = parseInt(userAnswer, 10);
    return Number.isFinite(n) && n === challenge.answer;
  }, [userAnswer, challenge, honeypot, mountedAt, tick]);

  const proof: AntiSpamProof | null = useMemo(() => {
    if (!verified) return null;
    return {
      answer: challenge.answer,
      token: `mf_${challenge.a}${challenge.op === "+" ? "p" : "m"}${challenge.b}_${challenge.answer}`,
    };
  }, [verified, challenge]);

  useEffect(() => {
    onVerifiedChange(verified, proof);
  }, [verified, proof, onVerifiedChange]);

  return (
    <div className="space-y-2 rounded-md border border-stone-200 bg-stone-50 p-3">
      <div className="flex items-center gap-2 text-xs font-medium text-stone-700">
        <ShieldCheck className="w-3.5 h-3.5" />
        Not a robot
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm tabular-nums">
          {challenge.a} {challenge.op} {challenge.b} =
        </span>
        <input
          type="text"
          inputMode="numeric"
          value={userAnswer}
          onChange={(e) => setUserAnswer(e.target.value.replace(/[^0-9-]/g, ""))}
          placeholder="?"
          className="w-16 h-8 px-2 text-sm border border-stone-200 rounded bg-white focus:outline-none focus:border-stone-400"
          autoComplete="off"
          required
        />
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 px-2"
          onClick={() => { setChallenge(makeChallenge()); setUserAnswer(""); }}
          title="New challenge"
        >
          <RefreshCw className="w-3 h-3" />
        </Button>
        {verified && (
          <span className="text-xs text-emerald-700 font-medium flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Verified
          </span>
        )}
      </div>
      {/* Honeypot — hidden from humans, bots fill it */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        aria-hidden
        style={{
          position: "absolute",
          left: "-9999px",
          top: "auto",
          width: 1,
          height: 1,
          opacity: 0,
        }}
      />
      <p className="text-[10px] text-stone-400">
        Solving this quick math keeps spam bots out — no tracking, no cookies.
      </p>
    </div>
  );
}
