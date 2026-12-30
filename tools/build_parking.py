#!/usr/bin/env python3
"""Builds the parking ticket pages under /parking/ (labs.heedifi.com).

Run from the repo root:  python3 tools/build_parking.py
Every fact used on the pages lives in FACTS below with its source. Change a fact there, re-run,
and every page updates. Nothing on these pages collects personal data (Phase 1).
"""
import html
import json
import os

BASE = 'https://labs.heedifi.com'
ROOT = 'parking'
CHECKED = '25 December 2026'
# Phase 2 switch: PARKING_PHASE2=1 python3 tools/build_parking.py swaps "Notify me" for the £9.99
# checkout. Only after Ops confirms the ICO fee is paid AND the API's PARKING_ON is "on".
PHASE2 = os.environ.get('PARKING_PHASE2') == '1'

# Facts we rely on, with sources. Only facts listed here appear on the pages.
FACTS = {
    'code_in_force': '21 December 2026',
    'sources': [
        ('Private Parking Code of Practice (GOV.UK)', 'https://www.gov.uk/government/publications/private-parking-code-of-practice/private-parking-code-of-practice'),
        ('Private Parking Code of Practice: transitional enforcement policy (GOV.UK)', 'https://www.gov.uk/government/publications/private-parking-code-of-practice/private-parking-code-of-practice-transitional-enforcement-policy'),
        ('Private Parking Code of Practice 2026: Explanatory Memorandum (GOV.UK)',
         'https://www.gov.uk/government/publications/private-parking-code-of-practice-2026-explanatory-memorandum/private-parking-code-of-practice-2026-explanatory-memorandum'),
    ],
    'popla_report': ('POPLA Annual Report 2022-23, appendix', 'https://www.popla.co.uk/jsycjdw1p8kq/Report2023/report2023appendix.pdf'),
    'debt_pap': ('Pre-Action Protocol for Debt Claims (Ministry of Justice)', 'https://www.justice.gov.uk/courts/procedure-rules/civil/pdf/protocols/debt-pap.pdf'),
}

CSP = ("default-src 'none'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self'; "
       "img-src 'self' data:; connect-src 'self' https://cloudflareinsights.com https://heedifi-api.heedifi.workers.dev/e"
       + (" https://heedifi-api.heedifi.workers.dev/checkout" if PHASE2 else "") + "; "
       "base-uri 'none'; object-src 'none'; font-src 'self'; form-action 'none'")

OPERATORS = [
    # slug, name, usual second-stage service (None = check the letter), POPLA 2022-23 (allowed, decided)
    ('parkingeye', 'ParkingEye', 'POPLA', (4001, 19676)),
    ('euro-car-parks', 'Euro Car Parks', 'POPLA', (1158, 6978)),
    ('ukpc', 'UKPC', None, (129, 1274)),
    ('smart-parking', 'Smart Parking', 'POPLA', (2664, 6140)),
    ('horizon-parking', 'Horizon Parking', 'POPLA', (333, 2057)),
    ('ncp', 'NCP', 'POPLA', (122, 592)),
    ('apcoa', 'APCOA', 'POPLA', (190, 1169)),
    ('excel-parking', 'Excel Parking', 'IAS', None),
    ('g24', 'G24', 'IAS', None),
    ('premier-park', 'Premier Park', 'POPLA', (217, 2388)),
]
DEBT = [('dcbl', 'DCBL'), ('drp', 'DRP'), ('bw-legal', 'BW Legal')]

E = html.escape


def page(path, title, desc, h1, lede, body, kicker='Private parking tickets', faq=None, extra_ld=None, extra_src=(), noindex=False, script='parking.js', csp=None):
    url = f'{BASE}/{path}'
    ld = [{'@type': 'Organization', '@id': 'https://heedifi.com/#org', 'name': 'Heedifi Ltd', 'url': 'https://heedifi.com/',
           'email': 'info@heedifi.com', 'identifier': 'Companies House 17588604'},
          {'@type': 'WebPage', 'url': url, 'name': title, 'description': desc, 'inLanguage': 'en-GB',
           'publisher': {'@id': 'https://heedifi.com/#org'}}]
    if faq:
        ld.append({'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q,
                   'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faq]})
    if extra_ld:
        ld.append(extra_ld)
    faq_html = ''
    if faq:
        faq_html = ('<section id="faq" aria-labelledby="faq-h" class="alt"><div class="wrap">'
                    '<div class="section-head center"><h2 id="faq-h">Questions</h2></div><div class="faq">'
                    + ''.join(f'<details><summary>{E(q)}</summary><div class="a"><p>{E(a)}</p></div></details>' for q, a in faq)
                    + '</div></div></section>')
    src = ''.join(f'<li><a href="{E(u)}" rel="noopener">{E(t)}</a></li>' for t, u in list(FACTS['sources']) + list(extra_src))
    return f'''<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="{csp or CSP}">{'<meta name="robots" content="noindex">' if noindex else ''}
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Heedifi">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:locale" content="en_GB">
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/css/brand.css"><link rel="stylesheet" href="/css/landing.css"><link rel="stylesheet" href="/css/labs.css"><link rel="stylesheet" href="/css/parking.css"><link rel="stylesheet" href="/css/v2.css">
<script type="application/ld+json">{json.dumps({'@context': 'https://schema.org', '@graph': ld}, ensure_ascii=False)}</script>
</head>
<body data-lab="lab-parking">
<a class="skip" href="#top">Skip to content</a>
<header class="top"><div class="wrap wide">
<a class="brand" href="/{ROOT}/"><img src="/img/labs/parking.svg" alt="" width="32" height="32">Parking Ticket Checker<small class="by">by Heedifi</small></a>
<nav class="nav" aria-label="Main"><a href="/{ROOT}/#check">Free check</a><a href="/{ROOT}/new-code/">The new Code</a><a href="/{ROOT}/popla-appeal/">POPLA</a><a href="/{ROOT}/ias-appeal/">IAS</a></nav>
<div class="head-cta"><a class="btn btn-primary btn-sm" href="/{ROOT}/#check">Check my ticket</a></div>
</div></header>
<main id="top">
<div class="hero"><div class="wrap"><div class="hero-copy">
<p class="pill"><span class="dot" aria-hidden="true"></span>{E(kicker)}</p>
<h1>{E(h1)}</h1>
<p class="lede">{lede}</p>
</div></div></div>
{body}
<section aria-labelledby="src-h"><div class="wrap">
<h2 id="src-h">Where these facts come from</h2>
<ul class="t-list">{src}</ul>
<p class="labnote">Checked {CHECKED}. This is general information, not legal advice. Heedifi Ltd is not connected to any parking operator, debt collector, POPLA or the IAS.</p>
</div></section>
{faq_html}
</main>
<footer><div class="wrap wide"><div class="foot-legal"><p>&copy; 2026 Heedifi Ltd. Registered in England and Wales, company no. <a href="https://find-and-update.company-information.service.gov.uk/company/17588604" rel="noopener">17588604</a>. Registered office: 66 Paul Street, London, England, EC2A 4NA. Heedifi Ltd is not VAT registered. <a href="mailto:info@heedifi.com">info@heedifi.com</a>. <a href="/{ROOT}/privacy/">Privacy</a></p></div></div></footer>
<script defer src="/js/{script}"></script>{'<script defer src="/js/labs.js"></script>' if PHASE2 and script == 'parking.js' else ''}
<script defer src="/js/funnel.js" data-site="lab"></script>
<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{{"token": "228b13600c8a42739315859d781ea232"}}'></script>
</body></html>
'''


CHECKER = f"""<section id="check" aria-labelledby="check-h"><div class="wrap">
<div class="tool" id="pk-tool">
<h2 id="check-h">Do the new rules help with my ticket?</h2>
<p>Answer a few questions. It takes about a minute, runs in your browser and sends nothing to us.</p>
<form id="pk-form" novalidate>
<fieldset><legend>Who sent the ticket?</legend>
<label class="choice"><input type="radio" name="who" value="private" required> A private company (it says "Parking Charge Notice")</label>
<label class="choice"><input type="radio" name="who" value="council"> A council or the police (it says "Penalty Charge Notice" or "Fixed Penalty")</label>
</fieldset>
<fieldset><legend>What date was the parking charge issued?</legend>
<label class="choice"><input type="radio" name="when" value="new" required> On or after {FACTS['code_in_force']}</label>
<label class="choice"><input type="radio" name="when" value="old"> Before {FACTS['code_in_force']}</label>
</fieldset>
<fieldset><legend>What best describes what happened?</legend>
<label class="choice"><input type="radio" name="what" value="paidexit" required> It's a camera (ANPR) car park and I paid in full before I left</label>
<label class="choice"><input type="radio" name="what" value="freereg"> It's a free camera car park and I entered my registration at the machine before I left</label>
<label class="choice"><input type="radio" name="what" value="exit"> I couldn't physically get out in time (for example queueing traffic inside the car park)</label>
<label class="choice"><input type="radio" name="what" value="chose"> I read the terms and chose not to park</label>
<label class="choice"><input type="radio" name="what" value="duty"> I was an emergency, health, breakdown or funeral vehicle on duty</label>
<label class="choice"><input type="radio" name="what" value="typo"> I paid, but made a small typo in my number plate (for example 0 instead of O)</label>
<label class="choice"><input type="radio" name="what" value="wrongreg"> I paid, but entered the wrong number plate (for example a partner's or my old car)</label>
<label class="choice"><input type="radio" name="what" value="notentered"> I was allowed to park, but my registration wasn't entered on the machine</label>
<label class="choice"><input type="radio" name="what" value="permit"> I had a valid permit but it wasn't on display</label>
<label class="choice"><input type="radio" name="what" value="badge"> I had a valid Blue Badge but it wasn't on display</label>
<label class="choice"><input type="radio" name="what" value="emergency"> I or a passenger fell ill, had an emergency, or a medical appointment or childcare overran</label>
<label class="choice"><input type="radio" name="what" value="breakdown"> My car broke down</label>
<label class="choice"><input type="radio" name="what" value="machine"> The payment machines didn't work and there was no other way to pay</label>
<label class="choice"><input type="radio" name="what" value="directions"> I stopped on a private road to check directions, or followed instructions from the police or site staff</label>
<label class="choice"><input type="radio" name="what" value="signs"> The signs were missing, hidden or unclear</label>
<label class="choice"><input type="radio" name="what" value="grace"> I was only a few minutes over my time</label>
<label class="choice"><input type="radio" name="what" value="other"> None of these</label>
</fieldset>
<fieldset id="pk-ev-set"><legend>Can you show evidence (a receipt, permit, letter, photo or note)?</legend>
<label class="choice"><input type="radio" name="ev" value="yes"> Yes</label>
<label class="choice"><input type="radio" name="ev" value="no"> No, or not yet</label>
</fieldset>
<fieldset><legend>How much does the notice ask for (the full amount, not the discount)?</legend>
<label class="choice"><input type="radio" name="amt" value="upto100" required> £100 or less</label>
<label class="choice"><input type="radio" name="amt" value="over100"> More than £100</label>
</fieldset>
<fieldset><legend>Where are you now?</legend>
<label class="choice"><input type="radio" name="stage" value="notice" required> I have the first notice</label>
<label class="choice"><input type="radio" name="stage" value="rejected"> The operator rejected my appeal</label>
<label class="choice"><input type="radio" name="stage" value="debt"> I've had a letter from a debt recovery firm</label>
<label class="choice"><input type="radio" name="stage" value="claim"> I've had a "Letter of Claim" or court papers</label>
</fieldset>
<fieldset id="pk-debt-set"><legend>Does the debt letter ask for more than £170 in total, or use words like "fine", "penalty", "bailiff" or "summons"?</legend>
<label class="choice"><input type="radio" name="dl" value="yes"> Yes</label>
<label class="choice"><input type="radio" name="dl" value="no"> No</label>
</fieldset>
<button class="btn btn-primary" type="submit">Show my result</button>
</form>
<div class="t-out" id="pk-out" tabindex="-1" aria-live="polite" hidden></div>
</div>
<p class="labnote">Runs in your browser: nothing you enter is sent to us or kept. You may have grounds to appeal; nobody can promise an outcome. Not legal advice.</p>
</div></section>"""

PRIV2 = """<section><div class="wrap">
<h2 id="terms">1. What you buy</h2>
<p>The parking ticket service costs £9.99 for one private parking charge. Heedifi Ltd (company no. 17588604, 66 Paul Street, London EC2A 4NA) provides it. You get a private web page, sent by email, where you:</p>
<ul class="t-list pk-ticks">
<li>add a photo of your notice, and we read the details for you to check;</li>
<li>get your deadlines, and email reminders 7 days and 2 days before each one;</li>
<li>get an appeal letter to the operator, based on what you tell us happened and the Private Parking Code of Practice;</li>
<li>if the operator rejects it, get a second-stage appeal for POPLA or IAS, whichever the rejection letter names.</li>
</ul>
<p>You send the letters yourself. We don't contact the operator for you, and we stop at POPLA or IAS: we don't write court defences.</p>
<h2 id="advice">2. Not legal advice</h2>
<p>This is general information and template letters, not legal advice. You may have grounds to appeal, but nobody can promise an outcome. If you get court papers, get advice, for example from Citizens Advice.</p>
<h2 id="refunds">3. Refunds and "Not cancelled? Get £5 back"</h2>
<ul class="t-list pk-ticks">
<li><strong>Changed your mind:</strong> email <a href="mailto:info@heedifi.com">info@heedifi.com</a> within 14 days of paying for a full refund.</li>
<li><strong>£5 back:</strong> if you sent the POPLA or IAS appeal we wrote and the final decision does not cancel the charge, upload that decision on your page and £5 is refunded to your card automatically. Once per order.</li>
<li>Refunds go back to the card you paid with. Banks usually take 3 to 10 working days to show them.</li>
</ul>
<h2 id="privacy">4. What we keep, why, and for how long</h2>
<ul class="t-list pk-ticks">
<li><strong>Your email address and order:</strong> to send your private link, receipt, reminders and refunds. Payment is taken by Revolut; we never see your card number.</li>
<li><strong>Your ticket photo and details</strong> (name on the notice, number plate, notice number, operator, dates, amounts, what happened and any final decision you upload): to read the notice, work out deadlines and write your letters.</li>
<li><strong>Why we may use it:</strong> to provide the service you paid for (contract), and to keep order and refund records the law requires (legal obligation).</li>
<li><strong>Security:</strong> case details and photos are stored encrypted. Your page opens only with the private link in your email.</li>
<li><strong>How long:</strong> case details and photos are deleted 90 days after your case closes, or 13 months after you paid if it never closes. Order and payment records are kept for 6 years for tax.</li>
</ul>
<h2 id="processors">5. Who helps us</h2>
<ul class="t-list pk-ticks">
<li><strong>Cloudflare:</strong> hosting and the encrypted database.</li>
<li><strong>Anthropic:</strong> reads the photo of your notice. Anthropic is in the USA, so the photo is sent outside the UK under Anthropic's data processing terms, which include safeguards for international transfers. Anthropic does not use it to train its models.</li>
<li><strong>Resend:</strong> sends our emails (EU region).</li>
<li><strong>Revolut:</strong> takes payments and refunds.</li>
</ul>
<h2 id="rights">6. Your rights</h2>
<p>You can ask for a copy of your data, ask us to correct it, or ask us to delete your case early: email <a href="mailto:info@heedifi.com">info@heedifi.com</a>. If you're unhappy with how we handle your data, you can complain to the Information Commissioner's Office (ico.org.uk).</p>
<h2 id="pages">7. The free pages</h2>
<p>The free checker runs in your browser and your answers never leave your device. Page counts are anonymous, with no cookies. Cloudflare Web Analytics gives cookie-free page statistics.</p>
<p>Questions: <a href="mailto:info@heedifi.com">info@heedifi.com</a>. Heedifi Ltd, 66 Paul Street, London EC2A 4NA.</p>
</div></section>"""
NOTIFY_BTN = """<button class="btn btn-primary" type="button" id="pk-notify">Notify me</button>
<p class="t-small" id="pk-notify-msg" aria-live="polite">We don't take your email yet. Pressing the button just tells us you want it. Bookmark this page: it goes live here.</p>"""
BUY = """<a class="btn btn-primary btn-lg paylink" data-plan="pk_ticket" href="mailto:info@heedifi.com?subject=Parking%20ticket%20service%20(%C2%A39.99)">Start my appeal: £9.99</a>
<p class="t-small">Secure card payment by Revolut. Full refund within 14 days if you change your mind. By paying you agree to the <a href="/parking/privacy/">terms and privacy notice</a>. Not legal advice.</p>"""
NOTIFY = f"""<section id="notify" aria-labelledby="notify-h" class="alt"><div class="wrap">
<div class="offer"><div>
<p class="kicker">{"Do it for me" if PHASE2 else "Coming soon"}</p>
<h2 id="notify-h">Track my deadlines and write my letters</h2>
<p>Snap your ticket and we'll work out every deadline, write your appeal to the operator, then your POPLA or IAS appeal if it's rejected, and remind you before each date.</p>
</div><div class="price">
<p class="amt">£9.99</p><p>One ticket, start to finish. Not cancelled? Get £5 back.</p>
{BUY if PHASE2 else NOTIFY_BTN}
</div></div>
</div></section>"""

CODE_LINE = (f"Since {FACTS['code_in_force']}, the government's Private Parking Code of Practice applies to new private parking charges. "
             "Its Appeals Charter lists situations where no charge should be issued, where a charge should be cancelled on appeal, and where it should be cut to £20. Operators are expected to follow it.")


def route_line(name, route):
    if route == 'POPLA':
        return f'{E(name)} is usually a British Parking Association member, so the second stage is normally <a href="/{ROOT}/popla-appeal/">POPLA</a>.'
    if route == 'IAS':
        return f'{E(name)} is usually an International Parking Community member, so the second stage is normally the <a href="/{ROOT}/ias-appeal/">IAS</a>.'
    return f'Sources differ on which appeals service {E(name)} uses, so go by its rejection letter: <a href="/{ROOT}/popla-appeal/">POPLA</a> or the <a href="/{ROOT}/ias-appeal/">IAS</a>.'


def steps_appeal(name, route, stats):
    stat = ''
    if stats:
        a, d = stats
        stat = (f'<p>In 2022-23, POPLA decided {d:,} appeals about {E(name)} charges and allowed {a:,} of them ({round(100 * a / d)}%). '
                'A clear appeal with evidence matters.</p>')
    return f"""<section aria-labelledby="how-h"><div class="wrap">
<h2 id="how-h">How to appeal a {E(name)} parking charge</h2>
<ol class="steps">
<li><strong>Don't ignore it, and don't pay yet if you want to appeal.</strong> Paying usually ends your appeal. Under the new Code you can appeal within 28 days of the notice reaching you, and the operator should reply within 28 days.</li>
<li><strong>Run the free check above.</strong> It shows whether one of the Appeals Charter situations fits what happened.</li>
<li><strong>Appeal to {E(name)} first,</strong> in writing, using the method on the notice. Say what happened, name the Appeals Charter ground, and attach your evidence (receipt, permit, appointment letter, photos). If you appealed within 28 days and it's rejected, the early payment discount should stay open for 14 more days.</li>
<li><strong>If {E(name)} rejects it,</strong> the rejection must tell you which independent appeals service to use. {route_line(name, route)} Keep any code on that letter: you need it to appeal.</li>
<li><strong>Keep copies of everything</strong> and note every date. If a debt recovery firm writes, see <a href="/{ROOT}/dcbl-letter/">what a debt letter means</a>.</li>
</ol>
{stat}
</div></section>"""


def faq_common(name):
    return [
        (f'Do I have to pay a {name} parking charge?',
         'A Parking Charge Notice from a private company is not a fine. It is a charge the company says you agreed to by parking there. You can appeal it. If it is not paid or cancelled, the company can try to recover it through the courts.'),
        ('What changed on 21 December 2026?',
         'The government\'s Private Parking Code of Practice came into force for charges issued from that date. It caps charges at £100, requires a discount of at least 40% for paying within 14 days, sets a consideration period of at least 5 minutes and a grace period of at least 10 minutes, and has an Appeals Charter listing when a charge should not be issued, should be cancelled, or should be cut to £20.'),
        ('How long do I have to appeal?',
         'Under the new Code, operators must let you appeal within 28 days of the notice reaching you. Check the dates on your notice and act before the earliest one.'),
        ('Is this legal advice?', 'No. It is general information to help you decide what to do. It is not legal advice.'),
    ]


def write(rel, s):
    p = os.path.join(ROOT, rel, 'index.html') if rel else os.path.join(ROOT, 'index.html')
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w') as f:
        f.write(s)
    return f'{BASE}/{ROOT}/' + (rel + '/' if rel else '')


def main():
    urls = []
    ops_list = ''.join(f'<li><a href="/{ROOT}/{o[0]}-appeal/">{E(o[1])} appeal</a></li>' for o in OPERATORS)
    debt_list = ''.join(f'<li><a href="/{ROOT}/{s}-letter/">{E(n)} letter</a></li>' for s, n in DEBT)
    hub_links = f"""<section aria-labelledby="by-h"><div class="wrap">
<h2 id="by-h">Guides by company</h2>
<div class="pk-cols"><div><h3>Parking operators</h3><ul class="t-list">{ops_list}</ul></div>
<div><h3>Debt recovery letters</h3><ul class="t-list">{debt_list}</ul></div>
<div><h3>Appeals</h3><ul class="t-list"><li><a href="/{ROOT}/new-code/">The new Code, in plain English</a></li><li><a href="/{ROOT}/popla-appeal/">POPLA appeal guide</a></li><li><a href="/{ROOT}/ias-appeal/">IAS appeal guide</a></li></ul></div></div>
</div></section>"""

    urls.append(write('', page(f'{ROOT}/', 'Private parking ticket checker: do the new 2026 rules help? | Heedifi',
        'Free check: since 21 December 2026 the Private Parking Code says some charges should be cancelled or cut to £20 on appeal. Answer a few questions to see if yours is one.',
        'Got a private parking ticket? See if the new rules give you grounds to appeal',
        E(CODE_LINE) + ' Check yours free in about a minute.',
        CHECKER + NOTIFY + hub_links, faq=faq_common('private'))))

    for slug, name, route, stats in OPERATORS:
        body = CHECKER + steps_appeal(name, route, stats) + NOTIFY + hub_links
        urls.append(write(f'{slug}-appeal', page(f'{ROOT}/{slug}-appeal/', f'{name} parking charge appeal: check the new 2026 rules first | Heedifi',
            f'Got a {name} Parking Charge Notice? Free check against the new Private Parking Code: when a charge should be cancelled or cut to £20, how to appeal to {name}, and your deadlines.',
            f'{name} parking charge? Check the new rules before you pay',
            E(CODE_LINE) + f' Check whether yours qualifies, then appeal to {E(name)} the right way, before your deadline.',
            body, kicker=f'{name} Parking Charge Notice', faq=faq_common(name),
            extra_src=[FACTS['popla_report']] if stats else [])))

    for slug, short in DEBT:
        body = f"""<section aria-labelledby="mean-h"><div class="wrap">
<h2 id="mean-h">What a letter from {E(short)} means</h2>
<ul class="t-list pk-ticks">
<li><strong>{E(short)} is a debt recovery firm</strong> writing about a parking charge for the company that issued it.</li>
<li><strong>A debt letter is not a court claim.</strong> It doesn't change whether the original charge was fair, and you can still dispute it.</li>
<li><strong>For charges issued from {FACTS['code_in_force']},</strong> the new Code lets operators add up to £70 for debt recovery, once, when the charge is overdue. That limit doesn't make the fee fair or payable in every case.</li>
<li><strong>No debt recovery while an appeal is open.</strong> Under the Code, operators shouldn't pursue the charge while your POPLA or IAS appeal is waiting for a decision.</li>
<li><strong>Debt letters shouldn't use words like "fine", "penalty", "bailiff" or "summons",</strong> and should point you to free advice. A letter that does may not follow the Code.</li>
<li><strong>A "Letter of Claim" is different.</strong> It is the formal step before court. Under the Pre-Action Protocol for Debt Claims you have 30 days from the date on the letter to reply, using the Reply Form that comes with it. Free help: Citizens Advice or National Debtline.</li>
</ul>
<p>Check the original charge against the new rules below. If an Appeals Charter situation fits, tell the parking company and {E(short)} in writing, and keep copies.</p>
</div></section>"""
        faq = [
            (f'Can {short} take money from my account?', 'No. A debt recovery firm cannot take money or goods without a court judgment and the court\'s own enforcement process.'),
            (f'Should I ignore a {short} letter?', 'It is better not to ignore it. Reply in writing if you dispute the charge, and keep copies. If you get a Letter of Claim or court papers, respond by the deadline on them.'),
            ('How much can be added for debt recovery?', f'For charges issued from {FACTS["code_in_force"]}, the new Code allows up to £70, added once when the charge is overdue. The Code says that limit does not make the fee fair or payable in every case.'),
            ('Is this legal advice?', 'No. It is general information. If you get court papers, get free advice from Citizens Advice or National Debtline.'),
        ]
        urls.append(write(f'{slug}-letter', page(f'{ROOT}/{slug}-letter/', f'{short} parking debt letter: what it means and what to do | Heedifi',
            f'Had a letter from {short} about a private parking charge? What it means, the £70 limit on debt fees under the new 2026 Code, and how to dispute the original charge.',
            f'Had a {short} letter about a parking charge? Here is what it means',
            f'A debt recovery letter about a private parking charge can feel alarming. It is not a court claim, and the original charge can still be challenged.',
            body + CHECKER + NOTIFY + hub_links, kicker='Parking debt letters', faq=faq, extra_src=[FACTS['debt_pap']])))

    code_body = f"""<section aria-labelledby="what-h"><div class="wrap">
<h2 id="what-h">The new Private Parking Code of Practice, in plain English</h2>
<p>The government's Private Parking Code of Practice came into force on {FACTS['code_in_force']} in England, Scotland and Wales, for charges issued from that date. It replaces the industry's own code. Operators are expected to follow it. If they don't, they risk losing access to car keepers' details from the DVLA. A few parts have until 19 March 2027 before they are enforced.</p>
<h3>Money and time</h3>
<ul class="t-list pk-ticks">
<li>Parking charges are capped at £100.</li>
<li>A discount of at least 40% if you pay within 14 days.</li>
<li>A consideration period of at least 5 minutes to read the signs and decide, before your parking starts.</li>
<li>A grace period of at least 10 minutes at the end of your time.</li>
<li>You can appeal within 28 days of the notice reaching you, and the operator should reply within 28 days.</li>
<li>Up to £70 can be added for debt recovery, once, when a charge is overdue.</li>
</ul>
<h3>Appeals Charter: no charge should be issued</h3>
<ul class="t-list pk-ticks">
<li>Emergency services, health workers on an emergency call, breakdown and recovery vehicles, and hearses, on duty.</li>
<li>Camera car parks where you paid in full before leaving, or entered your registration at a free car park's machine before leaving.</li>
<li>You couldn't physically leave in time, for example because of queueing traffic.</li>
<li>You read the terms and chose not to park.</li>
</ul>
<h3>Appeals Charter: cancelled on appeal, with reliable evidence</h3>
<ul class="t-list pk-ticks">
<li>A minor keying error in your number plate when you paid.</li>
<li>You paused on a private road to check directions, or followed instructions from the emergency services or the site.</li>
<li>Illness, an emergency, or a medical appointment or childcare that overran.</li>
<li>Your car broke down.</li>
<li>The payment machines didn't work and there was no reasonable other way to pay.</li>
<li>The operator broke the Code in a way linked to the charge, for example missing or unclear signs.</li>
</ul>
<h3>Appeals Charter: cut to £20, if paid within 14 days</h3>
<ul class="t-list pk-ticks">
<li>You had a valid permit but it wasn't on display.</li>
<li>You paid but entered the wrong number plate.</li>
<li>You were allowed to park but your registration wasn't entered on the machine.</li>
<li>A valid Blue Badge wasn't on display (the first time only).</li>
</ul>
<p>If your evidence isn't enough, the operator should give you a fair chance to send more before deciding.</p>
<h3>Independent appeals</h3>
<p>If the operator rejects your appeal, it must tell you which independent service to use. For most operators that is <a href="/{ROOT}/popla-appeal/">POPLA</a> or the <a href="/{ROOT}/ias-appeal/">IAS</a>. Operators must accept their decisions.</p>
</div></section>"""
    urls.append(write('new-code', page(f'{ROOT}/new-code/', 'Private Parking Code of Practice 2026 explained: £100 cap and the Appeals Charter | Heedifi',
        'The new Private Parking Code of Practice (from 21 December 2026) in plain English: £100 cap, grace periods, and when a charge should be cancelled or cut to £20.',
        'The new private parking rules, explained',
        f'What changed on {FACTS["code_in_force"]}, and how it helps when you appeal a private parking charge.',
        code_body + CHECKER + NOTIFY + hub_links, kicker='Private Parking Code of Practice', faq=faq_common('private'))))

    for slug, short, full, body_name in [('popla-appeal', 'POPLA', 'Parking on Private Land Appeals (POPLA)', 'British Parking Association (BPA)'),
                                         ('ias-appeal', 'IAS', 'the Independent Appeals Service (IAS)', 'International Parking Community (IPC)')]:
        code_hint = 'a 10-digit POPLA verification code' if short == 'POPLA' else 'the details you need to appeal to the IAS'
        body = f"""<section aria-labelledby="g-h"><div class="wrap">
<h2 id="g-h">How a {short} appeal works</h2>
<ol class="steps">
<li><strong>Appeal to the operator first.</strong> {E(short)} only looks at a charge after the operator has rejected your appeal.</li>
<li><strong>Check the rejection letter.</strong> Under the new Code it must tell you which independent appeals service to use. Operators that belong to the {E(body_name)} use {E(full)}, and the letter gives {code_hint}.</li>
<li><strong>Act before the deadline</strong> printed on the rejection letter.</li>
<li><strong>Make your case in writing.</strong> Say which part of the new Code applies (see the <a href="/{ROOT}/new-code/">Appeals Charter</a>), and attach your evidence: receipt, permit, appointment letter, photos.</li>
<li><strong>While it's waiting,</strong> the operator shouldn't pass the charge to debt recovery. The decision is binding on the operator.</li>
<li><strong>Keep copies</strong> of everything you send and receive.</li>
</ol>
</div></section>"""
        urls.append(write(slug, page(f'{ROOT}/{slug}/', f'{short} appeal guide: how to appeal a private parking charge | Heedifi',
            f'How to appeal a private parking charge to {short} after the operator rejects you, and how the new 2026 Appeals Charter can help your case.',
            f'How to appeal to {short}',
            f'If a parking operator has rejected your appeal, {E(full)} is the next step. Here is how it works, and how the new Code can help.',
            body + CHECKER + NOTIFY + hub_links, kicker=f'{short} appeals', faq=faq_common('private'))))

    priv = f"""<section><div class="wrap">
<h2>What we collect on these pages</h2>
<ul class="t-list pk-ticks">
<li><strong>The checker:</strong> nothing. It runs in your browser and your answers never leave your device.</li>
<li><strong>The "Notify me" button:</strong> one anonymous count that the button was pressed. No email, name or identifier.</li>
<li><strong>Page counts:</strong> an anonymous count per page, with the referring site's name only. No cookies. Browsers we use for our own checks are left out.</li>
<li><strong>Cloudflare Web Analytics:</strong> cookie-free page statistics.</li>
</ul>
<p>Questions: <a href="mailto:info@heedifi.com">info@heedifi.com</a>. Heedifi Ltd, 66 Paul Street, London EC2A 4NA.</p>
</div></section>"""
    if PHASE2:
        write('privacy', page(f'{ROOT}/privacy/', 'Terms and privacy: parking ticket service | Heedifi', 'Terms of the £9.99 Heedifi parking ticket service and what personal data it holds, why, and for how long.',
              'Terms and privacy', 'What you buy, how refunds work, and what we keep about you and your ticket.', PRIV2, kicker='Terms and privacy'))
    else:
        write('privacy', page(f'{ROOT}/privacy/', 'Privacy: parking ticket checker | Heedifi', 'What the Heedifi parking ticket pages collect: nothing personal.',
              'Privacy', 'These pages collect no personal data.', priv, kicker='Privacy'))

    # Phase 2 pages: private case page and thanks page. Not linked or indexed; the API refuses them
    # until PARKING_ON is switched on (after the ICO fee is paid).
    api = 'https://heedifi-api.heedifi.workers.dev'
    case_csp = CSP.replace(f'{api}/e', f'{api}/e {api}/parking/case {api}/parking/read {api}/parking/details {api}/parking/update').replace("img-src 'self' data:", "img-src 'self' data: blob:")
    case_body = f"""<section><div class="wrap">
<div class="tool" id="pc-app" aria-live="polite">
<p id="pc-msg">Loading your case…</p>
<div id="pc-photo" hidden>
<h2>1. Your ticket</h2>
<p>Take a clear photo of the front of your ticket or letter. We read it for you; you check the details.</p>
<label for="pc-file">Photo of the ticket</label><input id="pc-file" type="file" accept="image/*" capture="environment">
<p class="hint">We shrink the photo before sending. It is kept encrypted and deleted 90 days after your case closes.</p>
<p><button class="btn btn-secondary btn-sm" type="button" id="pc-skip">Type the details instead</button></p>
</div>
<form id="pc-details" hidden novalidate>
<h2>2. Check the details</h2>
<div class="row"><div><label for="f-operator">Parking company</label><input id="f-operator" name="operator" maxlength="80" required></div>
<div><label for="f-pcn">Notice number</label><input id="f-pcn" name="pcn" maxlength="40" required></div></div>
<div class="row"><div><label for="f-vrm">Number plate</label><input id="f-vrm" name="vrm" maxlength="12" required></div>
<div><label for="f-notice">How it arrived</label><select id="f-notice" name="notice" required><option value="">Choose</option><option value="windscreen">Left on the car</option><option value="postal">Posted to me</option></select></div></div>
<div class="row"><div><label for="f-event">Date of parking</label><input id="f-event" name="event_date" type="date"></div>
<div><label for="f-issue">Date on the notice</label><input id="f-issue" name="issue_date" type="date"></div></div>
<div class="row"><div><label for="f-amount">Full amount (£)</label><input id="f-amount" name="amount" type="number" min="0" max="10000" step="0.01"></div>
<div><label for="f-car">Car park</label><input id="f-car" name="car_park" maxlength="120"></div></div>
<div><label for="f-name">Your name (for the letter)</label><input id="f-name" name="name" maxlength="100" required></div>
<div><label for="f-ground">What happened</label><select id="f-ground" name="ground" required></select></div>
<div><label for="f-story">In your own words <span class="opt">(optional)</span></label><textarea id="f-story" name="story" maxlength="2000"></textarea></div>
<div><label for="f-evidence">Evidence you can attach, one per line <span class="opt">(optional)</span></label><textarea id="f-evidence" name="evidence" maxlength="900"></textarea></div>
<button class="btn btn-primary" type="submit">Save and write my appeal</button>
</form>
<div id="pc-case" hidden>
<h2>Your deadlines</h2><table class="t-table" id="pc-timeline"><tbody></tbody></table>
<h2 id="pc-letter-h">Your appeal letter</h2>
<textarea id="pc-letter" rows="16" readonly></textarea>
<p><button class="btn btn-secondary btn-sm" type="button" id="pc-copy">Copy letter</button> <button class="btn btn-secondary btn-sm" type="button" id="pc-dl">Download letter</button></p>
<h2>What's happened since?</h2>
<div id="pc-updates"></div>
</div>
</div>
<p class="labnote">General information and letters for you to send, not legal advice. You may have grounds to appeal; nobody can promise an outcome. We stop before court: we don't write court defences.</p>
</div></section>"""
    write('case', page(f'{ROOT}/case/', 'Your parking ticket case | Heedifi', 'Your private parking ticket case page.', 'Your parking ticket',
          'Your private page: we work out your deadlines and write your letters.', case_body, kicker='Your case', noindex=True, script='parking-case.js', csp=case_csp))
    thanks = f"""<section><div class="wrap"><div class="tool"><h2>Payment received</h2>
<p>Check your email: we've sent your private case link and your receipt. Open it and take a photo of your ticket to start.</p>
<p>Not there in a few minutes? Check spam, or email <a href="mailto:info@heedifi.com">info@heedifi.com</a>.</p></div></div></section>"""
    write('thanks', page(f'{ROOT}/thanks/', 'Thank you | Heedifi', 'Payment received.', 'Thank you', 'Your parking ticket case is ready.', thanks, kicker='Payment received', noindex=True))

    with open(os.path.join('tools', 'parking-urls.txt'), 'w') as f:
        f.write('\n'.join(urls) + '\n')
    print(len(urls), 'pages')


if __name__ == '__main__':
    main()
