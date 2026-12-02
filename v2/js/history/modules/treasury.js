// Treasury (realms/treasury.md; a first form, 2026-12-02): each realm's books, closed once a year, in rations (a
// person's food for a year), so it works before coin. It wires the death spiral the plan describes out of rules that
// exist: war → spending past income → debt and interest → a tax rise past what the people expect → the people's meter
// falls (meters.js reads R.taxUp as tax) → they pay less → more debt.
//
// Money in, per barony of the realm (Money in): its tax (the meters' flat TAX_RATE once the realm holds more than its
// village, + R.taxUp) × its people × exp(−its days from the seat ÷ the realm's reach) (far land sends less) × evasion
// (1 + H/200 of its people's meter, 0.5 to 1.2); the realm's sum × (1 − its corruption) × its gather techs (tGather).
// And tribute: a vassal's people pay TRIBUTE_SHARE more (as the meters count it), gathered the same way and sent up to
// its liege × withhold (1 + its lords' meter / 100, 0 to 1).
// Money out: the court and officials, COURT_SHARE of what it gathers; the year's wars (war.js books WAR_COST rations a
// man into R.spent, both sides); interest, INTEREST of the debt ÷ its credit techs (tCredit).
// The books: a surplus pays the debt first, then fills the reserve (R.gold), up to GOLD_YEARS of income × its storage
// techs (tStore: palace stores); past that it is spent (feasts). A deficit takes from the reserve, then borrows, up to
// CREDIT_YEARS + (tCredit − 1) years of income (none before the credit techs at CREDIT_YEARS 0: each step adds TECH_STEP
// of a year); what is still short raises taxes: R.taxUp
// += TAX_RAISE × the shortfall ÷ income, at most TAX_MAX. In a year without a shortfall the raise eases back, half in
// TAX_FALL_YEARS.
// Corruption (R.corrupt, the share lost on the way up) grows towards CORRUPT_MAX each year by CORRUPT_RATE × its
// corruption_growth techs (tCorrupt: Inspectors cut it) × (1 − exp(−baronies ÷ CORRUPT_SIZE)) of the way left: a big
// realm's officials skim more. A new realm starts clean.
// Not yet (treasury.md): structures' shares, tolls, plunder, the responses beyond raising taxes (debase, default,
// confiscate, sell offices, reform), paid armies and arrears, famine relief, buying mood, lords' purses.

import { exp } from '../math.js';
import { reachOf } from '../state.js';

let inc = new Float64Array(0), trib = new Float64Array(0);

export default {
    id: 'treasury', phase: 'economy', requires: [], world: [],
    run(st, ctx, dt) {
        const { K, bar, R } = st, live = st.live, L = live.n;
        if (inc.length < R.size) { inc = new Float64Array(R.size); trib = new Float64Array(R.size); }
        for (let i = 0; i < L; i++) { inc[live.a[i]] = 0; trib[live.a[i]] = 0; }
        // money in: each barony's tax to its holder
        for (let b = 0; b < st.n; b++) {
            const h = bar.holder[b];
            if (h < 0 || !(bar.people[b] > 0)) continue;
            const tax = (R.count[h] > 1 ? K.TAX_RATE : 0) + R.taxUp[h], tr = R.liege[h] >= 0 ? K.TRIBUTE_SHARE : 0;
            if (!(tax + tr > 0)) continue;
            const got = bar.people[b] * exp(-bar.distH[b] / reachOf(st, h)) * Math.min(1.2, Math.max(0.5, 1 + bar.pH[b] / 200));
            inc[h] += tax * got; trib[h] += tr * got;
        }
        for (let i = 0; i < L; i++) {
            const r = live.a[i];
            const keep = (1 - R.corrupt[r]) * (R.tGather ? R.tGather[r] : 1);
            inc[r] *= keep; trib[r] *= keep;
        }
        // tribute: up the tree, each vassal's to its liege, × withhold (its lords in unrest send less up; what they keep
        // stays in the vassal's books), one step a year (in st.live's order)
        for (let i = 0; i < L; i++) {
            const v = live.a[i], l = R.liege[v];
            if (l < 0) continue;
            const send = Math.min(1, Math.max(0, 1 + R.lords[v] / 100));
            inc[l] += trib[v] * send; inc[v] += trib[v] * (1 - send);
        }
        // the books
        const fall = exp(-dt * 0.6931471805599453 / K.TAX_FALL_YEARS);
        for (let i = 0; i < L; i++) {
            const r = live.a[i], income = inc[r] * dt;
            const credit = R.tCredit ? R.tCredit[r] : 1;
            const spend = K.COURT_SHARE * income + R.spent[r] + K.INTEREST * R.debt[r] / credit * dt;
            R.spent[r] = 0;
            let B = income - spend;
            if (B >= 0) {
                const pay = Math.min(B, R.debt[r]); R.debt[r] -= pay; B -= pay;
                R.gold[r] = Math.min(Math.max(R.gold[r], K.GOLD_YEARS * income / dt * (R.tStore ? R.tStore[r] : 1)), R.gold[r] + B);
                R.taxUp[r] *= fall;
            } else {
                let short = -B;
                const take = Math.min(short, R.gold[r]); R.gold[r] -= take; short -= take;
                const room = Math.max(0, (K.CREDIT_YEARS + credit - 1) * income / dt - R.debt[r]), lend = Math.min(short, room);
                R.debt[r] += lend; short -= lend;
                if (short > 0 && income > 0) R.taxUp[r] = Math.min(K.TAX_MAX, R.taxUp[r] + K.TAX_RAISE * short / income);
                else if (short > 0) R.taxUp[r] = Math.min(K.TAX_MAX, R.taxUp[r] + K.TAX_RAISE);
                else R.taxUp[r] *= fall;
            }
            // corruption grows with the realm's size
            const grow = K.CORRUPT_RATE * (R.tCorrupt ? R.tCorrupt[r] : 1) * (1 - exp(-R.count[r] / K.CORRUPT_SIZE));
            R.corrupt[r] += Math.max(0, K.CORRUPT_MAX - R.corrupt[r]) * (1 - exp(-grow * dt));
        }
    },
};
