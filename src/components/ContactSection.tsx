import { useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, ExternalLink, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { ClinicInfo } from '../types/clinic.ts';

interface ContactSectionProps {
  clinicInfo: ClinicInfo;
}

export default function ContactSection({ clinicInfo }: ContactSectionProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const mapsQuery =
    clinicInfo.coordinatesVerified && clinicInfo.latitude && clinicInfo.longitude
      ? `${clinicInfo.latitude},${clinicInfo.longitude}`
      : `${clinicInfo.name}, ${clinicInfo.fullAddress}`;
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    mapsQuery,
  )}`;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setError('');
    if (name.trim().length < 2 || (!phone.trim() && !email.trim()) || message.trim().length < 5) {
      setError('Please enter your name, a phone number or email, and your message.');
      return;
    }

    setSending(true);
    try {
      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not send message. Please try again.');
        return;
      }
      setSent(true);
      setName('');
      setPhone('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setError('Unable to reach server. Please call or WhatsApp the clinic directly.');
    } finally {
      setSending(false);
    }
  };

  const inputClass =
    'w-full px-4 py-3 rounded-xl bg-white border border-[#DCE7EF] text-sm text-[#152B40] placeholder:text-[#687C8F]/75 focus:border-[#1769AA] transition-colors';

  return (
    <section id="contact" className="py-20 lg:py-28 bg-white border-t border-[#DCE7EF]">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="max-w-2xl space-y-3 mb-12">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#1769AA]">
            <span className="w-6 h-px bg-[#1769AA]" aria-hidden="true" />
            <span>Visit & Contact</span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#123B60]">
            {clinicInfo.name}
          </h2>
          <p className="text-sm sm:text-base text-[#687C8F]">
            {clinicInfo.fullAddress}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Clinic Info, Hours & Location Card */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-3xl bg-[#F5F8FA] border border-[#DCE7EF] p-6 sm:p-7 space-y-5">
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#1769AA] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#123B60]">
                      Clinic Address
                    </h3>
                    <p className="text-sm text-[#687C8F] mt-0.5 leading-relaxed">
                      {clinicInfo.fullAddress}
                    </p>
                    {clinicInfo.coordinatesVerified &&
                      clinicInfo.latitude &&
                      clinicInfo.longitude && (
                        <p className="font-mono text-xs text-[#1769AA] mt-1 tabular-nums">
                          {clinicInfo.latitude}, {clinicInfo.longitude}
                        </p>
                      )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-[#1769AA] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#123B60]">
                      Phone & WhatsApp
                    </h3>
                    <p className="text-sm text-[#687C8F] mt-0.5 tabular-nums">
                      {clinicInfo.phone}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#1769AA] shrink-0 mt-0.5" />
                  <div className="w-full">
                    <h3 className="font-display text-sm font-semibold text-[#123B60] mb-1.5">
                      Opening Hours
                    </h3>
                    <div className="space-y-1.5 text-xs sm:text-sm">
                      {clinicInfo.openingHours.map((row, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-4 text-[#687C8F]"
                        >
                          <span className="font-medium text-[#152B40]">
                            {row.day}
                          </span>
                          <span className="tabular-nums text-right">
                            {row.closed ? 'Closed' : row.hours}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-[#DCE7EF]">
                <a
                  href={`tel:${clinicInfo.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#1769AA] text-white text-sm font-semibold hover:bg-[#123B60] transition-colors min-h-[44px]"
                >
                  <Phone className="w-4 h-4" />
                  Call Clinic
                </a>
                <a
                  href={`https://wa.me/${clinicInfo.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white text-[#152B40] border border-[#DCE7EF] text-sm font-semibold hover:border-[#1769AA] hover:text-[#1769AA] transition-colors min-h-[44px]"
                >
                  <MessageCircle className="w-4 h-4 text-[#1769AA]" />
                  WhatsApp
                </a>
              </div>
            </div>

            {/* Directions & Map Link Card */}
            <div className="rounded-3xl bg-[#F5F8FA] border border-[#DCE7EF] p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-[#123B60]">
                    Sanat Nagar, Rawalpora · Srinagar
                  </h3>
                  <p className="text-xs text-[#687C8F] mt-0.5">
                    {clinicInfo.coordinatesVerified
                      ? 'Verified clinic coordinates active'
                      : 'Open directions in Google Maps or confirm landmark details via phone'}
                  </p>
                </div>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DCE7EF] text-xs font-semibold text-[#1769AA] hover:border-[#1769AA] transition-colors whitespace-nowrap shrink-0"
                >
                  Directions
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Contact Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl bg-[#F5F8FA] border border-[#DCE7EF] p-6 sm:p-8 lg:p-10">
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#123B60] mb-2">
                Send a General Inquiry
              </h3>
              <p className="text-sm text-[#687C8F] mb-6">
                Questions about treatments, directions, or clinic timings? Leave us a message and our team will respond shortly.
              </p>

              {sent ? (
                <div className="rounded-2xl bg-white border border-[#DCE7EF] p-6 space-y-3">
                  <div className="flex items-center gap-2 text-[#123B60] font-display font-semibold">
                    <CheckCircle2 className="w-5 h-5 text-[#1769AA]" />
                    Message Received
                  </div>
                  <p className="text-sm text-[#687C8F]">
                    Thank you for contacting 32 Pearlz Dental World. Our clinic team will reply using your preferred contact method.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="text-xs font-semibold text-[#1769AA] hover:text-[#123B60] cursor-pointer"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="cnt-name"
                        className="block text-xs font-semibold text-[#123B60] mb-1.5"
                      >
                        Your Name *
                      </label>
                      <input
                        id="cnt-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Full name"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="cnt-phone"
                        className="block text-xs font-semibold text-[#123B60] mb-1.5"
                      >
                        Phone Number
                      </label>
                      <input
                        id="cnt-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91..."
                        className={`${inputClass} tabular-nums`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="cnt-email"
                        className="block text-xs font-semibold text-[#123B60] mb-1.5"
                      >
                        Email Address
                      </label>
                      <input
                        id="cnt-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="cnt-subject"
                        className="block text-xs font-semibold text-[#123B60] mb-1.5"
                      >
                        Topic
                      </label>
                      <input
                        id="cnt-subject"
                        type="text"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="e.g. Clinic Hours, Treatment Question"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="cnt-message"
                      className="block text-xs font-semibold text-[#123B60] mb-1.5"
                    >
                      Message *
                    </label>
                    <textarea
                      id="cnt-message"
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="How can our clinic team assist you?"
                      className={`${inputClass} resize-none`}
                    />
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs sm:text-sm text-red-800"
                    >
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-[#1769AA] text-white text-sm font-semibold hover:bg-[#123B60] disabled:opacity-60 transition-colors cursor-pointer min-h-[44px]"
                  >
                    {sending ? 'Sending...' : 'Send Message'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
