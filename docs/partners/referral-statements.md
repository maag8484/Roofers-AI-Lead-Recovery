# Partner referrals and monthly statements

Approved partner: **AIreceptionists.cc**. Code (case sensitive): `aireceptionists`.
Commission: **30% of collected subscription fees**. No automatic payouts or partner messages.

Partner link: https://www.roofaileadrecovery.com/?ref=aireceptionists
The same `?ref=aireceptionists` can be added to any public landing page.

## Attribution

Every built HTML page loads `/partner-referral.js`. It stores a validated ref code in a first-party cookie and local storage for 90 days from the latest explicit partner visit. A valid new ref replaces the previous ref. Plain visits do not extend the window. Either storage mechanism can work if the other is blocked. Codes accept 1–64 letters, numbers, underscores or hyphens. Previously stored codes without a timestamp cannot be treated as indefinitely valid.

SignupPage sends `signup_app: roof_ai` and the latest unexpired `partner_ref` through Supabase signup metadata. A BEFORE INSERT trigger on `auth.users` pins `{code,captured_at,source}` in `raw_app_meta_data.roof_partner_ref` (returned as `app_metadata` by Auth). Later edits to user metadata and later partner clicks cannot reassign an existing signup. This is attribution, not proof of referral or permission to bill.

Card setup and first paid subscription metadata copy `partner_ref` from that protected snapshot. Customer ownership is resolved through server-owned pilot quote/customer records and subscriptions, not a browser cookie at billing time. Attribution remains attached after the pilot and after the 90-day browser window ends. Existing valid Roof AI signup metadata is preserved by the migration; no invented historical ref is added.

All existing eligibility, pricing, 14-day pilot, call allowances and cancellation terms remain unchanged.

## Run the monthly report

1. Sign in with Cory's existing Roof AI **admin** account.
2. Open https://www.roofaileadrecovery.com/admin/partner-statements (sidebar: **Partner Statements**).
3. Leave code `aireceptionists`, choose the completed month as `YYYY-MM`, then **Generate statement**. Months use UTC, from the first day inclusive to the next month exclusive. The default is the previous month.
4. Review the customer table, collection/refund transactions and any review items. **Download detailed JSON** saves the exact report, including generated time and Stripe invoice/charge/refund IDs. Use it to prepare the partner statement. The page does not send or pay anything.

Current months are provisional. A blank roster is explicitly shown as no recorded attributed customers. Any Auth/database/Stripe failure returns an error rather than a zero or partial statement.

Admin endpoint: `POST https://vmafjqsthbrnjusowolj.supabase.co/functions/v1/partner-statement`

```json
{"ref":"aireceptionists","month":"2026-12"}
```

Use the existing Supabase client while authenticated as an admin:

```js
const { data, error } = await supabase.functions.invoke('partner-statement', {
  body: { ref: 'aireceptionists', month: '2026-12' }
});
```

Gateway JWT verification and an independent database admin check protect the endpoint. The partner commission registry is server-only; ordinary customers cannot read statements, change attribution or set commission rates. No secret key is exposed to the browser. The report uses existing server-only Auth Admin API access; it does not broaden SELECT access on `auth.users`.

## Calculation and reconciliation

- The report reads succeeded, captured Stripe charges for the selected month and matches their customer and paid subscription invoice. It handles pagination and deduplicates IDs.
- Only fully matched monthly subscription invoices qualify automatically. The invoice's `total_excluding_tax` reflects discounts (for example, a $299 invoice with the $100 founding discount contributes $199, not $299).
- Taxes and one-off call-pack payments are excluded. Stripe processing fees are not subtracted from the fee base.
- Successful refunds are deductions in the month of the refund, including refunds of earlier months' invoices. Refund amounts are allocated proportionally between fee and tax, rounded to cents per refund. Negative commission adjustments are retained, not silently zeroed.
- Commission is 30% of net fee collections, rounded to cents per customer, then summed. The original charge creation timestamp dates ordinary automatic subscription collections. Payments whose invoice confirmation falls in a different month are flagged for reconciliation.
- Disputed charges, new disputes against older collections, mixed invoices, partial/credit-funded/out-of-band payments, non-USD charges and ownership mismatches require review. Their automatically calculated commission excludes unresolved items. The report is not a final payable amount until review items are reconciled. Later dispute outcomes/recoveries and unusual refund tax allocations must be reconciled manually against Stripe before paying.
- This endpoint never creates accounts, Checkout sessions, charges, invoices, refunds or transfers. It does not mark invoices paid or update financial records.

For another approved partner, an operator can add its approved code and basis points in `public.roof_referral_partners` through privileged SQL. Tracking an arbitrary ref alone does not authorize a commission agreement.
