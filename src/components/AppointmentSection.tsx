import { useEffect, useState, type FormEvent } from 'react';
import { Calendar, CheckCircle2, MessageCircle, Phone } from 'lucide-react';
import type { ClinicInfo, DentalService } from '../types/clinic.ts';

interface AppointmentSectionProps {
  services: DentalService[];
  clinicInfo: ClinicInfo;
  preselectedService?: string;
}

const TIME_SLOTS = [
  'Morning (10:00 AM – 1:00 PM)',
  'Afternoon (1:00 PM – 4:00 PM)',
  'Evening (4:00 PM – 7:00 PM)',
];

export default function AppointmentSection({
  services,
  clinicInfo,
  preselectedService,
}: AppointmentSectionProps) {
  const [patientName, setPatientName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [preferredService, setPreferredService] = useState(
    preselectedService || services[0]?.title || 'General Dentistry',
  );
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState(TIME_SLOTS[0]);
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState<{
    patientName: string;
    preferredService: string;
    preferredDate: string;
    preferredTime: string;
  } | null>(null);

  useEffect(() => {
    if (preselectedService) {
      setPreferredService(preselectedService);
    }
  }, [preselectedService]);

  const todayStr = new Date().toISOString().split('T')[0];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (patientName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 8 || digits.length > 15) {
      setError('Please enter a valid phone number.');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please provide a valid email address or leave it empty.');
      return;
    }
    if (!preferredDate) {
      setError('Please choose a preferred date.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: patientName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          preferredService,
          preferredDate,
          preferredTime,
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not submit inquiry. Please try again.');
        return;
      }
      setSubmittedRecord({
        patientName: patientName.trim(),
        preferredService,
        preferredDate,
        preferredTime,
      });
    } catch {
      setError('Network error while sending inquiry. Please call +91 9419407672.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappText = encodeURIComponent(
    submittedRecord
      ? `Hello 32 Pearlz Dental World, I just submitted an appointment inquiry for ${submittedRecord.preferredService} on ${submittedRecord.preferredDate} (${submittedRecord.preferredTime}). Name: ${submittedRecord.patientName}.`
      : `Hello 32 Pearlz Dental World, I would like to inquire about an appointment for ${preferredService}.`,
  );
  const whatsappUrl = `https://wa.me/${clinicInfo.whatsappNumber}?text=${whatsappText}`;

  const inputClass =
    'w-full px-4 py-3 rounded-xl bg-[#F5F8FA] border border-[#DCE7EF] text-sm text-[#152B40] placeholder:text-[#687C8F]/75 focus:border-[#1769AA] focus:bg-white transition-colors';

  return (
    <section id="appointment" className="py-20 lg:py-28 bg-[#F5F8FA]">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Context Column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#1769AA]">
                <span className="w-6 h-px bg-[#1769AA]" aria-hidden="true" />
                <span>Appointment Inquiry</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#123B60]">
                Plan Your Visit with Comfort.
              </h2>
              <p className="text-sm sm:text-base text-[#687C8F] leading-relaxed">
                Share your preferred treatment, date, and timing below. Our reception team reviews every inquiry personally and confirms slot availability with you by phone or WhatsApp.
              </p>
            </div>

            <div className="rounded-3xl bg-white border border-[#DCE7EF] p-6 space-y-4">
              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-[#1769AA] mt-0.5 shrink-0" />
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#123B60]">
                    Confirmation Process
                  </h3>
                  <p className="text-xs sm:text-sm text-[#687C8F] mt-1 leading-relaxed">
                    Submitting this form logs your request directly for Dr. Goldie Bali&rsquo;s team. Your visit is finalized only after clinic availability is checked and confirmed with you.
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-[#DCE7EF] flex flex-wrap gap-3">
                <a
                  href={`tel:${clinicInfo.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5F8FA] border border-[#DCE7EF] text-xs sm:text-sm font-semibold text-[#152B40] hover:border-[#1769AA] hover:text-[#1769AA] transition-colors min-h-[44px]"
                >
                  <Phone className="w-4 h-4 text-[#1769AA]" />
                  {clinicInfo.phone}
                </a>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1769AA] text-white text-xs sm:text-sm font-semibold hover:bg-[#123B60] transition-colors min-h-[44px]"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Clinic
                </a>
              </div>
            </div>
          </div>

          {/* Right Form Card */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl bg-white border border-[#DCE7EF] p-6 sm:p-8 lg:p-10 shadow-xs">
              {submittedRecord ? (
                <div className="space-y-6 py-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#EAF4FB] border border-[#DCE7EF] flex items-center justify-center text-[#1769AA]">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#1769AA]">
                      Pending Clinic Confirmation
                    </p>
                    <h3 className="font-display text-2xl font-bold text-[#123B60]">
                      Thank You, {submittedRecord.patientName}.
                    </h3>
                    <p className="text-sm sm:text-base text-[#687C8F] leading-relaxed">
                      Your appointment inquiry for{' '}
                      <span className="font-semibold text-[#152B40]">
                        {submittedRecord.preferredService}
                      </span>{' '}
                      on{' '}
                      <span className="font-semibold text-[#152B40] tabular-nums">
                        {submittedRecord.preferredDate}
                      </span>{' '}
                      ({submittedRecord.preferredTime}) has been received by our clinic team. We will check clinic availability and contact you to confirm your appointment.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1769AA] text-white text-sm font-semibold hover:bg-[#123B60] transition-colors min-h-[44px]"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Send Summary on WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedRecord(null);
                        setPatientName('');
                        setPhone('');
                        setEmail('');
                        setMessage('');
                      }}
                      className="px-4 py-3 rounded-xl border border-[#DCE7EF] text-sm font-medium text-[#152B40] hover:border-[#1769AA] transition-colors cursor-pointer min-h-[44px]"
                    >
                      Submit Another Inquiry
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="apt-name"
                        className="block text-xs font-semibold text-[#123B60] mb-1.5"
                      >
                        Patient Name *
                      </label>
                      <input
                        id="apt-name"
                        type="text"
                        required
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        placeholder="Full name"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="apt-phone"
                        className="block text-xs font-semibold text-[#123B60] mb-1.5"
                      >
                        Phone Number *
                      </label>
                      <input
                        id="apt-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 94..."
                        className={`${inputClass} tabular-nums`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="apt-email"
                        className="block text-xs font-semibold text-[#123B60] mb-1.5"
                      >
                        Email (optional)
                      </label>
                      <input
                        id="apt-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="apt-service"
                        className="block text-xs font-semibold text-[#123B60] mb-1.5"
                      >
                        Preferred Dental Service *
                      </label>
                      <select
                        id="apt-service"
                        value={preferredService}
                        onChange={(e) => setPreferredService(e.target.value)}
                        className={inputClass}
                      >
                        {services.map((srv) => (
                          <option key={srv.id} value={srv.title}>
                            {srv.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="apt-date"
                        className="block text-xs font-semibold text-[#123B60] mb-1.5"
                      >
                        Preferred Date *
                      </label>
                      <input
                        id="apt-date"
                        type="date"
                        min={todayStr}
                        required
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className={`${inputClass} tabular-nums`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="apt-time"
                        className="block text-xs font-semibold text-[#123B60] mb-1.5"
                      >
                        Preferred Time *
                      </label>
                      <select
                        id="apt-time"
                        value={preferredTime}
                        onChange={(e) => setPreferredTime(e.target.value)}
                        className={inputClass}
                      >
                        {TIME_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="apt-message"
                      className="block text-xs font-semibold text-[#123B60] mb-1.5"
                    >
                      Additional Message
                    </label>
                    <textarea
                      id="apt-message"
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share any questions, comfort preferences, or preferred callback window..."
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

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <p className="text-xs text-[#687C8F]">
                      Availability is confirmed directly by our clinic reception team.
                    </p>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-[#1769AA] text-white text-sm font-semibold hover:bg-[#123B60] disabled:opacity-60 transition-colors cursor-pointer min-h-[44px]"
                    >
                      {submitting ? 'Submitting Inquiry...' : 'Submit Appointment Inquiry'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
