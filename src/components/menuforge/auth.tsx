"use client";

import { useState } from "react";
import { useNavigate } from "@/lib/client/router";
import { useAuth } from "@/lib/client/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UtensilsCrossed, Loader2, Mail, ArrowRight, ArrowLeft, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useSideConfirmation } from "./side-confirmation";
import { AntiSpamChallenge } from "./anti-spam";

type Stage = "form" | "otp";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const navigate = useNavigate();
  const { verifyOtp, refresh } = useAuth();
  const [stage, setStage] = useState<Stage>("form");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [antiSpamVerified, setAntiSpamVerified] = useState(false);
  const [getAntiSpamProof, setGetAntiSpamProof] = useState<(() => { answer: number; token: string } | null) | null>(null);

  const startResendCooldown = () => {
    setResendCooldown(30);
    const interval = setInterval(() => {
      setResendCooldown((prev) => { if (prev <= 1) { clearInterval(interval); return 0; } return prev - 1; });
    }, 1000);
  };

  const submitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!antiSpamVerified) {
      toast.error("Please complete the “Not a robot” challenge");
      return;
    }
    const proof = getAntiSpamProof?.() ?? null;
    if (!proof) {
      toast.error("Verification expired — please re-complete the challenge");
      return;
    }
    setLoading(true);
    try {
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const basePayload = mode === "register"
        ? { name: form.name, email: form.email, password: form.password }
        : { email: form.email, password: form.password };
      const payload = { ...basePayload, antiSpam: proof };
      const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), credentials: "include" });
      const data = await res.json();
      if (!res.ok) {
        useSideConfirmation.getState().show({ type: "error", title: mode === "register" ? "Could not create account" : "Sign in failed", description: data.error || "Wrong email or password. Please try again.", timeout: 5000 });
        toast.error(data.error || "Wrong email or password");
        return;
      }
      if (data.needsVerification) {
        setOtpEmail(data.email);
        setDevOtp(data.otp || null);
        setStage("otp");
        toast.success(data.message || "Verification code sent.");
      } else {
        await refresh();
        useSideConfirmation.getState().show({ type: "success", title: mode === "register" ? "Welcome to MENUFORGE" : "Welcome back", description: "You are now signed in." });
        navigate("/dashboard");
      }
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  };

  const submitOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.length !== 6) { toast.error("Enter the 6-digit code"); return; }
    setLoading(true);
    try {
      const result = await verifyOtp(otpEmail, otpCode);
      if (result.ok) {
        useSideConfirmation.getState().show({ type: "success", title: "Email verified", description: "Your account is now active. Welcome to MENUFORGE!" });
        navigate("/dashboard");
      } else {
        useSideConfirmation.getState().show({ type: "error", title: "Verification failed", description: result.error || "Wrong code. Please check and try again.", timeout: 5000 });
        toast.error(result.error || "Wrong code");
      }
    } catch (e: any) {
      useSideConfirmation.getState().show({ type: "error", title: "Verification failed", description: e.message, timeout: 5000 });
    } finally { setLoading(false); }
  };

  const resendOtp = async () => {
    if (resendCooldown > 0) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/resend-otp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: otpEmail }), credentials: "include" });
      const data = await res.json();
      if (res.ok) { setDevOtp(data.otp || null); toast.success(data.message || "New code sent."); startResendCooldown(); }
      else { toast.error(data.error || "Failed to resend"); }
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  };

  if (stage === "otp") {
    return (
      <div className="min-h-screen grid md:grid-cols-2 bg-stone-50">
        <div className="hidden md:flex flex-col justify-between p-10 bg-stone-900 text-white">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-amber-500 grid place-items-center">
              <UtensilsCrossed className="w-4 h-4 text-stone-900" />
            </div>
            <span className="font-semibold tracking-tight">MENUFORGE</span>
          </div>
          <div>
            <h2 className="text-3xl font-bold leading-tight">One last step.<br />Verify your email.</h2>
            <p className="mt-4 text-stone-300 text-sm">We sent a 6-digit code to your email. Enter it to activate your account.</p>
          </div>
          <div className="text-stone-400 text-xs">© MENUFORGE</div>
        </div>
        <div className="flex items-center justify-center p-6">
          <Card className="w-full max-w-md bg-white">
            <CardHeader>
              <button onClick={() => { setStage("form"); setOtpCode(""); }} className="text-xs text-stone-500 flex items-center gap-1 mb-2 hover:text-stone-900">
                <ArrowLeft className="w-3 h-3" /> Back
              </button>
              <CardTitle>Enter verification code</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-start gap-3 p-3 bg-amber-50 rounded-md mb-3">
                <Mail className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900">We sent a 6-digit code to <strong>{otpEmail}</strong>. Enter it below to activate your account.</div>
              </div>
              <div className="flex items-start gap-2 p-2.5 bg-stone-50 rounded-md mb-4 border border-stone-200">
                <span className="text-stone-400 text-xs flex-shrink-0 mt-0.5">ⓘ</span>
                <div className="text-xs text-stone-600"><strong>Didn&apos;t get it?</strong> Check your <strong>junk</strong> or <strong>spam</strong> folder. The email comes from <span className="font-mono">pure.logic.channel@gmail.com</span>. You can also click <strong>&quot;Resend code&quot;</strong> below.</div>
              </div>
              {devOtp && (
                <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-md mb-4">
                  <div className="text-xs text-blue-900"><strong>Dev mode:</strong> Your verification code is <span className="font-mono font-bold text-lg tracking-wider">{devOtp}</span><br /><span className="text-blue-700">(In production, this would only be sent via email — never displayed.)</span></div>
                </div>
              )}
              <form onSubmit={submitOtp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="otp">6-digit code</Label>
                  <Input id="otp" inputMode="numeric" pattern="[0-9]*" maxLength={6} required autoFocus value={otpCode} onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ""))} placeholder="000000" className="text-center text-2xl tracking-[0.5em] font-mono" />
                </div>
                <Button type="submit" className="w-full" disabled={loading || otpCode.length !== 6}>
                  {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <ArrowRight className="w-4 h-4 mr-2" />}
                  Verify & continue
                </Button>
              </form>
              <div className="mt-4 text-center">
                <button onClick={resendOtp} disabled={resendCooldown > 0 || loading} className="text-xs text-stone-500 hover:text-stone-900 disabled:opacity-50 inline-flex items-center gap-1">
                  <RefreshCw className="w-3 h-3" />
                  {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : "Resend code"}
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-stone-50">
      <div className="hidden md:flex flex-col justify-between p-10 bg-stone-900 text-white">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-md bg-amber-500 grid place-items-center">
            <UtensilsCrossed className="w-4 h-4 text-stone-900" />
          </div>
          <span className="font-semibold tracking-tight">MENUFORGE</span>
        </div>
        <div>
          <h2 className="text-3xl font-bold leading-tight">Your menu.<br />Reimagined for the QR era.</h2>
          <p className="mt-4 text-stone-300 text-sm">Import, design, generate QR codes, and receive orders on WhatsApp. No paid APIs, no app download for your customers.</p>
        </div>
        <div className="text-stone-400 text-xs">© MENUFORGE</div>
      </div>
      <div className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md bg-white">
          <CardHeader>
            <CardTitle>{mode === "register" ? "Create your account" : "Sign in"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={submitForm} className="space-y-4">
              {mode === "register" && (
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@restaurant.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 6 characters" />
              </div>
              <AntiSpamChallenge
                onVerifiedChange={setAntiSpamVerified}
                registerProofGetter={setGetAntiSpamProof}
              />
              <Button type="submit" className="w-full" disabled={loading || !antiSpamVerified}>
                {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {mode === "register" ? "Create account" : "Sign in"}
              </Button>
              <div className="text-sm text-center text-stone-500">
                {mode === "register" ? (
                  <>Already have an account?{" "}<button type="button" className="text-stone-900 underline" onClick={() => navigate("/login")}>Sign in</button></>
                ) : (
                  <>New to MENUFORGE?{" "}<button type="button" className="text-stone-900 underline" onClick={() => navigate("/register")}>Create an account</button></>
                )}
              </div>
            </form>
            <div className="mt-4 pt-4 border-t border-stone-100 text-xs text-stone-500 text-center">Demo: owner@menuforge.demo / demo1234</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}