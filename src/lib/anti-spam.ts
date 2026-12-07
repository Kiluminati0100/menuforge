/**
 * Server-side anti-spam verifier.
 *
 * The client sends `{ answer: number, token: string }` from the
 * AntiSpamChallenge component. The token format is:
 *   mf_<a><p|m><b>_<answer>
 * where p = "+", m = "-". We rebuild the expected token from the answer
 * (the math is so simple we just brute-force a/b from 1..8) and compare.
 *
 * If the proof is missing, malformed, or the answer is wrong, we reject.
 * This stops bots that hit /api/auth/register directly without rendering
 * the React form.
 */

export interface AntiSpamProof {
  answer: number
  token: string
}

export function verifyAntiSpam(proof: any): boolean {
  if (!proof || typeof proof !== "object") return false
  const { answer, token } = proof
  if (typeof answer !== "number" || !Number.isFinite(answer)) return false
  if (typeof token !== "string" || !token.startsWith("mf_")) return false

  // Brute-force the challenge back from the answer.
  // a in 1..8, b in 1..8, op in {+, -}
  for (let a = 1; a <= 8; a++) {
    for (let b = 1; b <= 8; b++) {
      for (const op of ["p", "m"] as const) {
        const expected = op === "p" ? a + b : a - b
        if (expected === answer) {
          const expectedToken = `mf_${a}${op}${b}_${expected}`
          if (token === expectedToken) return true
        }
      }
    }
  }
  return false
}
