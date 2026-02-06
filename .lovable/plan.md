
# Comprehensive Security Review Report

## Executive Summary

This security review identified **14 findings** across authentication, database security, edge functions, and payment processing. The overall security posture is **moderate** with some critical areas requiring immediate attention.

---

## Critical Findings (Immediate Action Required)

### 1. Leaked Password Protection Disabled
**Severity:** ⚠️ WARNING  
**Location:** Authentication Configuration

Users can create accounts with passwords that have been exposed in known data breaches, making accounts vulnerable to credential stuffing attacks.

**Recommendation:**
- Enable leaked password protection in the authentication settings
- Enforce minimum password complexity requirements

---

### 2. Infinite Recursion in Tournament Participants RLS Policy
**Severity:** 🔴 ERROR  
**Location:** `tournament_participants` table RLS policy

The postgres logs show:
```
infinite recursion detected in policy for relation "tournament_participants"
```

The current policy creates a self-referencing loop:
```sql
USING condition: (EXISTS ( SELECT 1
   FROM tournament_participants tp
  WHERE ((tp.tournament_id = tournament_participants.tournament_id) AND (tp.user_id = auth.uid()))))
```

**Recommendation:**
Create a security definer function to avoid recursion:
```sql
CREATE OR REPLACE FUNCTION public.is_tournament_participant(p_tournament_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM tournament_participants
    WHERE tournament_id = p_tournament_id AND user_id = auth.uid()
  )
$$;
```
Then update the policy to use this function.

---

### 3. Close-Tournament-Trades Function Missing Authentication
**Severity:** 🔴 ERROR  
**Location:** `supabase/functions/close-tournament-trades/index.ts`

This edge function has **no authentication check** and uses the service role key directly. Anyone can call this endpoint to close tournament trades.

**Current Code (Lines 23-36):**
```typescript
serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }
  // No auth check - directly uses service role
  const supabase = createClient(supabaseUrl, supabaseServiceKey);
```

**Recommendation:**
- Add admin role verification OR
- Convert to a scheduled job using Supabase cron instead of an exposed endpoint
- At minimum, add a secret key check for scheduled invocations

---

### 4. Close-Expired-Trades Function Missing Authentication  
**Severity:** 🔴 ERROR  
**Location:** `supabase/functions/close-expired-trades/index.ts`

Same issue as above - this function processes all expired trades without any authentication.

**Recommendation:**
Same as finding #3 - add authentication or convert to scheduled job.

---

## High Severity Findings

### 5. Referral Codes Publicly Readable
**Severity:** ⚠️ HIGH  
**Location:** `referral_codes` table RLS policy

```sql
Policy: 'Anyone can view referral codes for validation'
USING condition: true
```

This exposes all referral codes and their associated user IDs to any authenticated user, enabling:
- User enumeration
- Mapping the entire user base
- Targeting referral code owners

**Recommendation:**
Create a secure validation function instead:
```sql
CREATE OR REPLACE FUNCTION public.validate_referral_code(p_code text)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT user_id FROM referral_codes WHERE code = p_code LIMIT 1
$$;
```
Then restrict the SELECT policy to own codes only.

---

### 6. Platform Settings Publicly Readable
**Severity:** ⚠️ HIGH  
**Location:** `platform_settings` table RLS policy

```sql
Policy: 'Anyone can view settings'
USING condition: true
```

The sample data shows this exposes:
- Nagad gateway configuration (including environment settings)
- Minimum withdrawal amounts
- Commission percentages
- Feature toggle states

**Recommendation:**
- Create separate tables for public vs. private settings
- Add a `is_public` column and filter accordingly
- Move sensitive payment gateway configs to secrets-only access

---

### 7. Nagad Payment - Weak Cryptography Implementation
**Severity:** ⚠️ HIGH  
**Location:** `supabase/functions/nagad-create-payment/index.ts`

Lines 40-63 show placeholder cryptography:
```typescript
// For now, we'll use base64 encoding as a placeholder
return base64Encode(data);
```

The RSA encryption and signing functions are not properly implemented, just using Base64 encoding which provides **no security**.

**Recommendation:**
- Implement proper RSA-OAEP encryption using Web Crypto API
- Or use a tested crypto library for Deno
- This is critical for production payments

---

## Medium Severity Findings

### 8. Tournament Participants Financial Data Visible to All Members
**Severity:** ⚠️ MEDIUM  
**Location:** `tournament_participants` table

All participants in a tournament can view each other's:
- `tournament_balance`
- `total_profit`
- `prize_won` amounts

While some visibility is expected for leaderboards, consider hiding sensitive financial details.

**Recommendation:**
- Create a view or function that only returns rank and relative position
- Hide exact balance/profit values from non-admin users

---

### 9. Edge Functions CORS Configuration Too Permissive
**Severity:** ⚠️ MEDIUM  
**Location:** All edge functions

All functions use:
```typescript
'Access-Control-Allow-Origin': '*'
```

**Recommendation:**
- Restrict to your domain in production:
```typescript
'Access-Control-Allow-Origin': 'https://yourdomain.com'
```

---

### 10. Referral Commission Relationships Expose User Connections
**Severity:** ⚠️ MEDIUM  
**Location:** `referral_commissions` table

The `from_user_id` field reveals which users referred whom, potentially exposing user relationships.

**Recommendation:**
- Consider not exposing `from_user_id` in client queries
- Use aggregated commission data instead of transaction-level detail

---

## Low Severity / Informational Findings

### 11. Support Ticket Replies Complex RLS
**Severity:** ℹ️ INFO  
**Location:** `ticket_replies` table

Complex EXISTS clauses in RLS policies can have edge cases. Currently looks correct but should be tested thoroughly.

---

### 12. Referral Relationships Visible to Both Parties
**Severity:** ℹ️ INFO  
**Location:** `referral_relationships` table

Both referrer and referred can see the relationship. This is likely intentional but users should be informed.

---

### 13. Tournament Trades Only Visible to Owner
**Severity:** ℹ️ INFO  
**Location:** `tournament_trades` table

This is correct for preventing strategy copying. Just ensure leaderboard calculations don't leak trade details.

---

### 14. Admin Role Verification Pattern
**Severity:** ℹ️ INFO  
**Location:** Throughout codebase

The `is_admin()` and `has_role()` security definer functions are properly implemented. Good security pattern.

---

## Security Architecture Summary

```text
┌─────────────────────────────────────────────────────────────────────┐
│                         SECURITY LAYERS                              │
├─────────────────────────────────────────────────────────────────────┤
│  AUTHENTICATION                                                      │
│  ├─ ✅ Proper session management via Supabase Auth                  │
│  ├─ ✅ Admin role verification with security definer functions      │
│  ├─ ⚠️ Leaked password protection DISABLED                          │
│  └─ ✅ Email redirect properly configured                           │
├─────────────────────────────────────────────────────────────────────┤
│  ROW LEVEL SECURITY (82 policies)                                   │
│  ├─ ✅ Most tables have proper RLS enabled                          │
│  ├─ 🔴 tournament_participants has recursion issue                  │
│  ├─ ⚠️ referral_codes publicly readable                             │
│  ├─ ⚠️ platform_settings publicly readable                          │
│  └─ ✅ Sensitive tables (wallets, trades) properly protected        │
├─────────────────────────────────────────────────────────────────────┤
│  EDGE FUNCTIONS (10 functions)                                      │
│  ├─ ✅ Payment webhooks have signature verification                 │
│  ├─ ✅ place-trade has proper auth + balance checks                 │
│  ├─ 🔴 close-expired-trades NO authentication                       │
│  ├─ 🔴 close-tournament-trades NO authentication                    │
│  └─ ⚠️ All use permissive CORS (*)                                  │
├─────────────────────────────────────────────────────────────────────┤
│  PAYMENT SECURITY                                                    │
│  ├─ ✅ NOWPayments IPN signature verification                       │
│  ├─ ✅ NowPayBD duplicate transaction detection                     │
│  ├─ ⚠️ Nagad uses placeholder cryptography                          │
│  └─ ✅ Balance updates use service role (bypass RLS)                │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Recommended Action Plan

### Immediate (This Week)
1. Fix tournament_participants RLS recursion issue
2. Add authentication to close-expired-trades and close-tournament-trades functions
3. Enable leaked password protection

### Short-term (This Month)  
4. Implement proper Nagad cryptography
5. Restrict referral_codes visibility
6. Create public/private settings separation
7. Restrict CORS to production domain

### Ongoing
8. Regular security audits of RLS policies
9. Monitor postgres logs for policy errors
10. Penetration testing before major releases

---

## Technical Implementation Notes

### Fix for Tournament Participants RLS (Priority 1)

```sql
-- 1. Create security definer function
CREATE OR REPLACE FUNCTION public.user_in_tournament(p_tournament_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM tournament_participants
    WHERE tournament_id = p_tournament_id AND user_id = auth.uid()
  )
$$;

-- 2. Drop old policy
DROP POLICY IF EXISTS "Users can view all participants in tournaments they joined" ON tournament_participants;

-- 3. Create new policy using function
CREATE POLICY "Users can view tournament participants"
ON tournament_participants FOR SELECT
USING (
  auth.uid() = user_id OR 
  public.user_in_tournament(tournament_id) OR
  public.is_admin()
);
```

### Add Auth to Close Trades Functions (Priority 2)

Convert these to scheduled jobs or add secret key verification:

```typescript
// Add at the start of the function
const cronSecret = Deno.env.get('CRON_SECRET');
const providedSecret = req.headers.get('x-cron-secret');

if (!cronSecret || providedSecret !== cronSecret) {
  return new Response(
    JSON.stringify({ error: 'Unauthorized' }),
    { status: 401, headers: corsHeaders }
  );
}
```
