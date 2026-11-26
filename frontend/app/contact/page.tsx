'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Info, Mail, MapPin, Phone } from 'lucide-react';
import { useAuth } from '@/lib/auth/AuthContext';
import { useI18n } from '@/lib/i18n';
import { submitSupportTicket } from '@/lib/api/catalog';
import { ApiError } from '@/lib/api/client';
import { PublicShell } from '@/components/layout/PublicShell';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

const contactSchema = z.object({
  subject: z.string().min(4, 'Please enter a short subject'),
  category: z.enum(['general', 'order_help', 'tailor_onboarding', 'measurement_assistance']),
  description: z.string().min(10, 'Please describe how we can help (at least 10 characters)'),
});
type ContactValues = z.infer<typeof contactSchema>;

export default function ContactPage() {
  const { user } = useAuth();
  const { locale } = useI18n();
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { category: 'general' },
  });

  const onSubmit = async (values: ContactValues) => {
    setServerError(null);
    if (!user) {
      setServerError(
        locale === 'te'
          ? 'సపోర్ట్ టికెట్ పంపడానికి దయచేసి ముందుగా లాగిన్ అవ్వండి లేదా నేరుగా support@tejstitch.in కు ఇమెయిల్ చేయండి.'
          : 'Please sign in to submit a tracked support ticket, or email support@tejstitch.in directly.'
      );
      return;
    }
    try {
      await submitSupportTicket(values);
      setSubmitted(true);
      reset();
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Unable to submit ticket. Please try again.');
    }
  };

  return (
    <PublicShell>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="space-y-2">
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-tejstitch-wine">
            {locale === 'te' ? 'సహాయం & సంప్రదింపులు' : 'Contact & Guntur Support Desk'}
          </h1>
          <p className="text-base text-stone-600">
            {locale === 'te'
              ? 'మీ ఆర్డర్, కొలతలు లేదా టైలర్ రిజిస్ట్రేషన్ గురించి ఏదైనా సహాయం కావాలంటే మమ్మల్ని సంప్రదించండి.'
              : 'Need help with measurements, an order, or SHG tailor registration? Reach our Guntur team.'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <Card className="p-6 space-y-4 bg-white">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-tejstitch-wine shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-bold text-sm text-tejstitch-charcoal">
                    {locale === 'te' ? 'గుంటూరు కేంద్రం' : 'Guntur Hub'}
                  </h2>
                  <p className="text-sm text-stone-600">
                    {locale === 'te'
                      ? 'బ్రోడిపేట & అరండల్‌పేట, గుంటూరు, ఆంధ్రప్రదేశ్ 522002'
                      : 'Brodipet & Arundalpet, Guntur, Andhra Pradesh 522002'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-tejstitch-wine shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-bold text-sm text-tejstitch-charcoal">
                    {locale === 'te' ? 'సహాయ కేంద్రం (తెలుగు & ఇంగ్లీష్)' : 'Helpline (Telugu & English)'}
                  </h2>
                  <p className="text-sm text-stone-600">
                    +91 863-000-0000 •{' '}
                    {locale === 'te' ? 'సోమ–శని, ఉదయం 9 నుండి రాత్రి 7 వరకు' : 'Mon–Sat, 9:00 AM – 7:00 PM'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-tejstitch-wine shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-bold text-sm text-tejstitch-charcoal">
                    {locale === 'te' ? 'ఇమెయిల్' : 'Email'}
                  </h2>
                  <p className="text-sm text-stone-600">support@tejstitch.in</p>
                </div>
              </div>
            </Card>
          </div>

          <Card className="lg:col-span-7 p-6 sm:p-8 space-y-5 bg-white">
            <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">
              {locale === 'te' ? 'సపోర్ట్ టికెట్ పంపండి' : 'Send a Support Request'}
            </h2>

            {!user && (
              <div className="rounded-xl bg-tejstitch-cream border border-tejstitch-rose/60 p-3.5 text-xs text-tejstitch-charcoal flex items-start gap-2">
                <Info className="w-4 h-4 text-tejstitch-wine shrink-0 mt-0.5" />
                <span>
                  {locale === 'te' ? 'సపోర్ట్ టికెట్లు మీ ఖాతాకు లింక్ చేయబడతాయి. ' : 'Support tickets require an authenticated session. '}
                  <Link href="/login" className="font-bold text-tejstitch-wine underline">
                    {locale === 'te' ? 'లాగిన్ అవ్వండి' : 'Sign in here'}
                  </Link>
                  .
                </span>
              </div>
            )}

            {submitted && (
              <div className="rounded-xl bg-emerald-100 text-emerald-900 p-4 text-sm font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {locale === 'te'
                    ? 'మీ సపోర్ట్ అభ్యర్థన నమోదు చేయబడింది!'
                    : 'Your support request has been submitted!'}
                </span>
              </div>
            )}

            {serverError && (
              <div role="alert" className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-800">
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="category" className="block text-sm font-semibold text-tejstitch-charcoal">
                  {locale === 'te' ? 'విషయం రకం' : 'Topic'}
                </label>
                <select
                  id="category"
                  {...register('category')}
                  className="w-full min-h-[48px] rounded-xl border border-tejstitch-beige bg-white px-4 text-sm focus:border-tejstitch-wine focus:outline-none"
                >
                  <option value="general">{locale === 'te' ? 'సాధారణ ప్రశ్న' : 'General Question'}</option>
                  <option value="order_help">{locale === 'te' ? 'ఆర్డర్ / ఆల్టరేషన్ సహాయం' : 'Order / Alteration Help'}</option>
                  <option value="measurement_assistance">{locale === 'te' ? 'ఇంటి వద్ద కొలతల సహాయం' : 'Home Measurement Assistance'}</option>
                  <option value="tailor_onboarding">{locale === 'te' ? 'టైలర్ లేదా SHG నమోదు' : 'Tailor & SHG Onboarding'}</option>
                </select>
              </div>

              <Input
                label={locale === 'te' ? 'శీర్షిక' : 'Subject'}
                placeholder={locale === 'te' ? 'బ్లౌజ్ కొలతల సహాయం కావాలి' : 'Need help with blouse measurements'}
                error={errors.subject?.message}
                {...register('subject')}
              />

              <div className="space-y-1.5">
                <label htmlFor="description" className="block text-sm font-semibold text-tejstitch-charcoal">
                  {locale === 'te' ? 'వివరాలు' : 'Message'}
                </label>
                <textarea
                  id="description"
                  rows={4}
                  {...register('description')}
                  className="w-full rounded-xl border border-tejstitch-beige bg-white p-3.5 text-sm focus:border-tejstitch-wine focus:outline-none"
                  placeholder={locale === 'te' ? 'మీ ప్రశ్నను ఇక్కడ రాయండి...' : 'Write your question here...'}
                />
                {errors.description && <p className="text-sm text-red-700">{errors.description.message}</p>}
              </div>

              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? '...' : locale === 'te' ? 'అభ్యర్థన పంపండి' : 'Submit Support Ticket'}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </PublicShell>
  );
}
