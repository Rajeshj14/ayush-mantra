'use client';

import { useState } from 'react';
import Image from 'next/image';

const RATINGS = ['Terrible', 'Poor', 'Okay', 'Good', 'Excellent'];
const EMOJIS = ['😞', '😟', '😐', '😊', '🤩'];

const LOGO_SRC = '/logos.png';
const CLINIC_NAME = 'Ayush Mantra Ayurveda & Siddha Hospital';

// TODO: replace with Ayush Mantra's own review link from Google Business Profile
// (Home → "Ask for reviews" → https://g.page/r/<id>/review). Until then this opens
// the Google Maps listing search, where patients can tap "Write a review".
const GOOGLE_REVIEW_URL =
  'https://www.google.com/maps/search/?api=1&query=' +
  encodeURIComponent('Ayush Mantra Ayurveda Siddha Hospital Nungambakkam Chennai');

// Identifies these submissions in the API, the Google Sheet ("Review" tab) and TeleCRM.
const FORM_NAME = 'review-leads';
const SHEET_TAB = 'Review';

/* Ayush Mantra palette */
const C = {
  forest: '#0B2D23',
  forest2: '#103C30',
  cream: '#F3EFDF',
  gold: '#D9B653',
  sage: '#A5AD83',
};

function wordCount(str: string) {
  return str.trim().split(/\s+/).filter(Boolean).length;
}

export default function ReviewPage() {
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [formDone, setFormDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [callback, setCallback] = useState(true);
  const [message, setMessage] = useState('');
  const [msgError, setMsgError] = useState('');

  function handleStar(index: number) {
    setSelected(index + 1);
    setTimeout(() => setSubmitted(true), 600);
  }

  function handleChange() {
    setSubmitted(false);
    setFormDone(false);
    setMsgError('');
  }

  async function handleFeedbackSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (wordCount(message) < 5) {
      setMsgError('Your message is too short. Please add a few more words.');
      return;
    }
    setMsgError('');
    setLoading(true);

    try {
      await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formName: FORM_NAME,
          sheet: SHEET_TAB,
          source: 'Review Page',
          name,
          phone,
          concern: `${message} | Rating: ${selected}/5 | Callback: ${callback ? 'Yes' : 'No'}`,
          message,
          pageUrl: window.location.href,
          rating: selected ? String(selected) : '',
          callback: callback ? 'Yes' : 'No',
        }),
      });
    } catch {
      // still show success to user even if network fails
    }

    setLoading(false);
    // Low ratings (1–3) stop here — they are NOT sent to the Google review
    // funnel. Only 4–5 star raters see the Google button (SCREEN 2B).
    setFormDone(true);
  }

  const isLowRating = selected !== null && selected <= 3;

  const iconTile =
    'w-16 h-16 rounded-2xl bg-[#D9B653]/15 border border-[#D9B653]/40 flex items-center justify-center';
  const label = 'text-[11px] font-semibold text-[#0B2D23]/65 uppercase tracking-[0.12em]';
  const field =
    'w-full min-w-0 bg-white border border-[#0B2D23]/15 rounded-xl px-3 py-2.5 text-[14px] text-[#0B2D23] placeholder-[#0B2D23]/35 outline-none focus:border-[#D9B653] transition-colors';
  const heading = 'font-semibold text-[#0B2D23] leading-tight';

  return (
    <main
      className="relative min-h-screen flex items-center justify-center px-4 py-8 overflow-hidden"
      style={{ background: C.cream, color: C.forest }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 60% 50% at 50% 40%, rgba(217,182,83,0.22) 0%, transparent 70%), radial-gradient(ellipse 45% 40% at 85% 90%, rgba(165,173,131,0.28) 0%, transparent 70%), radial-gradient(ellipse 40% 35% at 10% 10%, rgba(16,60,48,0.10) 0%, transparent 70%)',
        }}
      />

      <div className="relative w-full max-w-md bg-white border border-[#D9B653]/35 rounded-[28px] px-6 sm:px-8 py-9 flex flex-col items-center gap-5 shadow-[0_24px_70px_-30px_rgba(11,45,35,0.45)]">
        <div aria-hidden="true" className="absolute inset-x-10 top-0 h-[3px] rounded-b-full" style={{ background: C.gold }} />

        {/* Header */}
        <div className="flex flex-col items-center gap-2">
          <Image src={LOGO_SRC} alt={CLINIC_NAME} width={180} height={89} preload className="h-auto w-[170px]" />
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#103C30]/70 text-center">
            {CLINIC_NAME}
          </p>
        </div>

        {/* ── SCREEN 1: Star rating ── */}
        {!submitted && (
          <>
            <div className={iconTile}>
              <span className="text-3xl">{selected ? EMOJIS[selected - 1] : '😌'}</span>
            </div>

            <div className="text-center">
              <h2 className={`${heading} text-[30px]`}>How was your experience?</h2>
              <p className="text-[#0B2D23]/70 text-[15px] mt-1 leading-relaxed">
                Please rate your visit. Your feedback<br />helps us improve our care.
              </p>
            </div>

            <div className="flex gap-2.5">
              {RATINGS.map((r, i) => {
                const filled = selected !== null && i < selected;
                return (
                  <button
                    key={i}
                    onClick={() => handleStar(i)}
                    className={`relative w-12 h-12 rounded-xl flex items-center justify-center text-[22px] transition-all duration-200 active:scale-90 cursor-pointer ${
                      filled
                        ? 'bg-[#D9B653] text-[#0B2D23] border border-[#D9B653] shadow-[0_8px_20px_-10px_rgba(217,182,83,0.9)]'
                        : 'bg-[#F3EFDF] border border-[#0B2D23]/10 text-[#0B2D23]/25 hover:border-[#D9B653] hover:text-[#D9B653]'
                    }`}
                    aria-label={r}
                  >
                    ★
                  </button>
                );
              })}
            </div>

            <p className="text-[12px] font-semibold text-[#103C30] tracking-[0.16em] min-h-[18px] uppercase">
              {selected ? RATINGS[selected - 1] : 'Select your rating'}
            </p>
          </>
        )}

        {/* ── SCREEN 2A: Low rating (1–3) → feedback form ── */}
        {submitted && isLowRating && !formDone && (
          <>
            <div className={iconTile}>
              <span className="text-3xl">💬</span>
            </div>

            <div className="text-center">
              <h2 className={`${heading} text-[28px]`}>Tell us how we can improve</h2>
              <p className="text-[#0B2D23]/70 text-[14px] mt-1 leading-relaxed">
                We&apos;re sorry your experience was not perfect.<br />Please share your concern with us.
              </p>
            </div>

            <form onSubmit={handleFeedbackSubmit} className="w-full flex flex-col gap-4">
              <div className="flex max-sm:flex-col gap-3">
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <label className={label} htmlFor="rv-name">Name</label>
                  <input
                    id="rv-name"
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Enter your name"
                    required
                    className={field}
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <label className={label} htmlFor="rv-phone">Phone</label>
                  <div className="flex min-w-0 bg-white border border-[#0B2D23]/15 rounded-xl overflow-hidden focus-within:border-[#D9B653] transition-colors">
                    <span className="bg-[#D9B653]/15 px-3 flex items-center text-[13px] font-semibold text-[#0B2D23]/70 border-r border-[#D9B653]/35">+91</span>
                    <input
                      id="rv-phone"
                      type="tel"
                      inputMode="numeric"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      placeholder="10-digit"
                      maxLength={10}
                      required
                      className="flex-1 min-w-0 px-3 py-2.5 text-[14px] text-[#0B2D23] placeholder-[#0B2D23]/35 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span className={label}>Request a Callback?</span>
                <div className="flex gap-3">
                  {[true, false].map(v => (
                    <button
                      key={String(v)}
                      type="button"
                      onClick={() => setCallback(v)}
                      className={`relative flex-1 py-2.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                        callback === v
                          ? 'bg-[#0B2D23] text-[#F3EFDF] border border-[#0B2D23]'
                          : 'bg-[#F3EFDF] border border-[#0B2D23]/10 text-[#0B2D23]/55 hover:border-[#D9B653]'
                      }`}
                    >
                      {v ? 'Yes' : 'No'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className={label} htmlFor="rv-msg">Message</label>
                <textarea
                  id="rv-msg"
                  value={message}
                  onChange={e => { setMessage(e.target.value); if (msgError) setMsgError(''); }}
                  placeholder="Write your message here"
                  rows={4}
                  className={`${field} resize-none ${msgError ? '!border-red-400' : ''}`}
                />
                {msgError && <p className="text-red-600 text-[12px] mt-0.5">{msgError}</p>}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="relative w-full bg-[#0B2D23] text-[#F3EFDF] font-semibold py-3.5 rounded-xl text-[13px] tracking-[0.12em] uppercase transition-colors hover:bg-[#D9B653] hover:text-[#0B2D23] active:scale-95 disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Submitting...' : 'Submit Feedback'}
              </button>
            </form>

            <button onClick={handleChange} className="text-[#0B2D23]/60 text-[14px] tracking-wide hover:text-[#103C30] underline-offset-4 hover:underline transition-colors cursor-pointer">
              Change rating
            </button>
          </>
        )}

        {/* ── SCREEN 2B: High rating (4–5) → thank you + Google ── */}
        {submitted && !isLowRating && (
          <>
            <div className={iconTile}>
              <span className="text-3xl">🎉</span>
            </div>

            <div className="text-center">
              <h2 className={`${heading} text-[32px]`}>Thank you for your feedback!</h2>
              <p className="text-[#0B2D23]/70 text-[15px] mt-1 leading-relaxed">
                We&apos;re glad you had a great experience.<br />Please share it with us.
              </p>
            </div>

            <a
              href={GOOGLE_REVIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="relative w-full flex items-center justify-between rounded-xl px-4 py-3.5 transition-colors duration-200 active:scale-95 group no-underline bg-[#0B2D23] hover:bg-[#103C30]"
              style={{ color: C.cream }}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#D9B653] text-[#0B2D23] flex items-center justify-center">
                  <span className="text-[16px]">★</span>
                </div>
                <div>
                  <p className="font-semibold text-[16px] tracking-wide">Share Your Experience</p>
                  <p className="text-[13px] opacity-70">Continue to Google Reviews</p>
                </div>
              </div>
              <span className="text-[18px] font-light text-[#D9B653] transition-transform group-hover:translate-x-1">→</span>
            </a>

            <button onClick={handleChange} className="text-[#0B2D23]/60 text-[14px] tracking-wide hover:text-[#103C30] underline-offset-4 hover:underline transition-colors cursor-pointer">
              Change rating
            </button>
          </>
        )}

        {/* ── SCREEN 3: After low rating form submitted ── */}
        {formDone && (
          <>
            <div className={iconTile}>
              <span className="text-3xl">🙏</span>
            </div>
            <div className="text-center">
              <h2 className={`${heading} text-[28px]`}>Thank you for your feedback!</h2>
              <p className="text-[#0B2D23]/70 text-[14px] mt-1 leading-relaxed">
                We appreciate your honesty and<br />will work to improve.
              </p>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
